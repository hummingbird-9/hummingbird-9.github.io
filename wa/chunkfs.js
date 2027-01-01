/*
 * A read-only file system over a static, chunked archive for the browser build.
 *
 * The game's whole 4.66 GB folder is stored once, in path-sorted order, as one
 * archive split into fixed-size chunks (1 MB by default).  manifest.json maps
 * each game path to [path, archiveOffset, size].  A read fetches only the
 * archive chunks it touches; the chunks are immutable static files, so a CDN
 * (or the browser cache) keeps them.  This needs no Range requests and no
 * dynamic server route, which is what makes a plain static host possible.
 *
 * Synchronous XMLHttpRequest is what makes this possible at all: the module
 * runs in a Web Worker, whose "main thread" may block, and that is the thread
 * the runtime's file calls run on (pthreads proxy their calls to it).
 *
 *   mountChunkFS(FS, '/game', {url: 'chunks', manifest: ...})
 *   chunkfsReadFile(manifest, 'chunks', '__gta_sa.wasm__', build)
 */
'use strict';

function chunkfsFetch(manifest, base, chunkIndex, version)
{
    var xhr = new XMLHttpRequest();
    var name = ('000000' + chunkIndex).slice(-6) + '.bin';
    var url = base + '/' + name;
    if (version)
        url += '?v=' + encodeURIComponent(version);
    try {
        xhr.open('GET', url, false);
        xhr.responseType = 'arraybuffer';
        xhr.send();
    } catch (error) {
        throw new Error('chunkfs: cannot fetch ' + url + ': ' + error);
    }
    if ((xhr.status !== 200 && xhr.status !== 206) || !xhr.response)
        throw new Error('chunkfs: ' + url + ': HTTP ' + xhr.status);
    return new Uint8Array(xhr.response);
}

function chunkfsFind(manifest, path)
{
    var wanted = path.toLowerCase();
    for (var i = 0; i < manifest.files.length; i++) {
        if (manifest.files[i][0].toLowerCase() === wanted)
            return manifest.files[i];
    }
    return null;
}

function chunkfsReadArchive(handle, offset, size)
{
    var out = new Uint8Array(size);
    var read = handle.read(out, {at: offset});
    if (read !== size)
        throw new Error('chunkfs: OPFS archive short read at ' + offset + ' (' + read + '/' + size + ')');
    return out;
}

/*
 * Reads a whole file out of the archive without an Emscripten FS.  The boot
 * uses this for the wasm, which has to be in hand before createGTASA runs.
 */
function chunkfsReadFile(manifest, base, path, version, opfsHandle)
{
    var entry = chunkfsFind(manifest, path);
    if (!entry)
        throw new Error('chunkfs: no such file in the manifest: ' + path);
    if (opfsHandle)
        return chunkfsReadArchive(opfsHandle, entry[1], entry[2]);
    var offset = entry[1];
    var size = entry[2];
    var chunkSize = manifest.chunkSize;
    var out = new Uint8Array(size);
    var done = 0;
    while (done < size) {
        var at = offset + done;
        var index = Math.floor(at / chunkSize);
        var chunk = chunkfsFetch(manifest, base, index, version);
        var within = at - index * chunkSize;
        if (within >= chunk.length)
            throw new Error('chunkfs: short chunk ' + index + ' for ' + path);
        var take = Math.min(size - done, chunk.length - within);
        out.set(chunk.subarray(within, within + take), done);
        done += take;
    }
    return out;
}

function mountChunkFS(FS, mountpoint, options)
{
    var ENOENT = 44, EISDIR = 31, EINVAL = 28, EIO = 29, ENOTDIR = 54, EROFS = 69;
    // the guest's open flags, as Emscripten hands them to a stream: O_RDONLY is 0, so any of these means a write
    var O_WRONLY = 1, O_RDWR = 2, O_CREAT = 64, O_TRUNC = 512, O_APPEND = 1024;
    var CHUNK = options.manifest.chunkSize;
    // Shared read-ahead cache (page -> worker, no XHR): must match index.html's CHUNK_CACHE_* constants.
    var SHARED_SLOTS = 32;
    var SHARED_SLOT_SIZE = 1048576;
    var SHARED_META_WORDS = SHARED_SLOTS * 4;
    var SHARED_DATA_OFFSET = SHARED_META_WORDS * 4;
    var sharedSab = self.webandreasChunkCache || null;
    var sharedMeta = sharedSab ? new Int32Array(sharedSab, 0, SHARED_META_WORDS) : null;
    var sharedData = sharedSab ? new Uint8Array(sharedSab, SHARED_DATA_OFFSET, SHARED_SLOTS * SHARED_SLOT_SIZE) : null;
    function takeSharedChunk(index)
    {
        if (!sharedMeta)
            return null;
        for (var i = 0; i < SHARED_SLOTS; i++) {
            var base = i * 4;
            if (Atomics.load(sharedMeta, base) === 2 && Atomics.load(sharedMeta, base + 1) === index) {
                if (Atomics.compareExchange(sharedMeta, base, 2, 3) === 2) {
                    var length = Math.min(Atomics.load(sharedMeta, base + 2), SHARED_SLOT_SIZE);
                    var bytes = sharedData.slice(i * SHARED_SLOT_SIZE, i * SHARED_SLOT_SIZE + length);
                    Atomics.store(sharedMeta, base, 0);
                    return bytes;
                }
            }
        }
        return null;
    }
    // The persistent service-worker cache already holds every fetched chunk, so this only needs the hot working set;
    // 32 MB keeps the current area and radio reads in RAM without holding tens of MB of cold chunks.
    var CHUNKS = 32;
    if (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4)
        CHUNKS = 24;

    var base = options.url;
    var opfs = options.opfsHandle || null;
    var opfsScratch = opfs ? new Uint8Array(options.manifest.chunkSize) : null;
    var opfsChunkIndex = -1;
    var opfsChunkLength = 0;
    var stats = {requests: 0, bytes: 0, cacheHits: 0, files: options.manifest.files.length};

    var chunks = new Map();
    var chunkOrder = [];

    // ---- the tree the manifest describes, as the device's nodes' data ----

    function directory(name, lower)
    {
        return {name: name, lower: lower, dir: true, size: 0, offset: 0, children: new Map()};
    }

    function buildTree(entries)
    {
        var root = directory('', '');
        for (var index = 0; index < entries.length; index++) {
            var path = entries[index][0];
            var offset = entries[index][1];
            var size = entries[index][2];
            var parts = path.split('/');
            var node = root, lower = '';
            for (var i = 0; i < parts.length; i++) {
                lower = (lower ? lower + '/' : '') + parts[i].toLowerCase();
                var key = parts[i].toLowerCase();
                var child = node.children.get(key);
                if (!child) {
                    child = directory(parts[i], lower);
                    node.children.set(key, child);
                }
                if (i === parts.length - 1) {
                    child.dir = false;
                    child.offset = offset;
                    child.size = size;
                    child.children = null;
                }
                node = child;
            }
        }
        return root;
    }

    var root = buildTree(options.manifest.files);

    // Loose-file mods: the launcher sends path -> bytes. A matching game path is served from the mod instead of the
    // archive; new loose files (data/text/etc.) are added to the tree. Files inside IMG archives are not overridable
    // here because the game addresses those by offset, not by path.
    var modCount = 0;
    function applyMod(path, bytes)
    {
        var parts = path.split('/');
        var node = root;
        for (var i = 0; i < parts.length; i++) {
            var key = parts[i].toLowerCase();
            if (!key)
                continue;
            if (i === parts.length - 1) {
                if (node.children && node.children.get(key) && node.children.get(key).dir)
                    return;
                var file = node.children.get(key);
                if (!file) {
                    file = directory(parts[i], path.toLowerCase());
                    node.children.set(key, file);
                }
                file.dir = false;
                file.children = null;
                file.offset = 0;
                file.size = bytes.length;
                file.mod = bytes;
                modCount++;
            } else {
                var dir = node.children.get(key);
                if (!dir) {
                    dir = directory(parts[i], path.toLowerCase());
                    node.children.set(key, dir);
                }
                if (!dir.children)
                    return;
                node = dir;
            }
        }
    }
    if (options.mods) {
        for (var modPath in options.mods) {
            if (Object.prototype.hasOwnProperty.call(options.mods, modPath))
                applyMod(modPath, options.mods[modPath]);
        }
    }

    // ---- the bytes ----

    function chunkAt(index, filePath)
    {
        if (opfs) {
            if (opfsChunkIndex !== index) {
                var read = opfs.read(opfsScratch, {at: index * CHUNK});
                if (read <= 0)
                    throw new Error('chunkfs: OPFS archive has no chunk ' + index);
                opfsChunkIndex = index;
                opfsChunkLength = read;
            }
            stats.cacheHits++;
            return opfsChunkLength === CHUNK ? opfsScratch : opfsScratch.subarray(0, opfsChunkLength);
        }
        // The game worker never returns to its event loop, so promise callbacks here can starve. The page owns the
        // read-ahead scheduler instead; it can fetch while this worker is blocked in the synchronous read.
        var ahead = filePath && filePath.indexOf('audio/') === 0 ? 64 : 32;
        try {
            self.postMessage({type: 'prefetch', start: index + 1, count: ahead});
        } catch (error) {}
        var found = chunks.get(index);
        if (found) {
            stats.cacheHits++;
            return found;
        }
        var shared = takeSharedChunk(index);
        if (shared) {
            stats.cacheHits++;
            chunks.set(index, shared);
            chunkOrder.push(index);
            while (chunkOrder.length > CHUNKS)
                chunks.delete(chunkOrder.shift());
            return shared;
        }
        var bytes = chunkfsFetch(options.manifest, base, index);
        stats.requests++;
        stats.bytes += bytes.length;
        chunks.set(index, bytes);
        chunkOrder.push(index);
        while (chunkOrder.length > CHUNKS)
            chunks.delete(chunkOrder.shift());
        return bytes;
    }

    function readAt(data, position, length)
    {
        var out = new Uint8Array(length);
        var done = 0;
        while (done < length) {
            var at = data.offset + position + done;
            var index = Math.floor(at / CHUNK);
            var chunk = chunkAt(index, data.lower);
            var within = at - index * CHUNK;
            if (within >= chunk.length)
                throw new FS.ErrnoError(EIO);
            var take = Math.min(length - done, chunk.length - within);
            out.set(chunk.subarray(within, within + take), done);
            done += take;
        }
        return out;
    }

    // ---- the device ----

    function fileMode(data)
    {
        return (data.dir ? 0o040555 : 0o100444);
    }

    // one node per entry, kept: a file's inode number has to be the same on every stat of it
    var nodes = new Map();

    function createNode(parent, name, data)
    {
        var known = nodes.get(data);
        if (known)
            return known;
        var node = FS.createNode(parent, name, fileMode(data), 1);
        node.node_ops = node_ops;
        node.stream_ops = stream_ops;
        node.data = data;
        nodes.set(data, node);
        return node;
    }

    var node_ops = {
        getattr: function (node)
        {
            // Emscripten's writeStat calls getTime on the three times: they are Dates, not seconds
            var now = new Date();
            return {
                dev: 1, ino: node.id, mode: node.mode, nlink: 1, uid: 0, gid: 0, rdev: 1,
                size: node.data.size, atime: now, mtime: now, ctime: now,
                blksize: 4096, blocks: Math.ceil(node.data.size / 512),
            };
        },
        setattr: function (node, attr)
        {
            // read-only: the timestamps a lookup might set are the only thing this mount could take, and it takes none
            if (attr.size !== undefined || attr.mode !== undefined)
                throw new FS.ErrnoError(EROFS);
            return node_ops.getattr(node);
        },
        lookup: function (parent, name)
        {
            if (name === '.' || name === '')
                return parent;
            if (name === '..')
                return parent.parent || parent;
            var children = parent.data.children;
            if (!children)
                throw new FS.ErrnoError(ENOTDIR);
            var child = children.get(name.toLowerCase());
            if (!child)
                throw new FS.ErrnoError(ENOENT);
            return createNode(parent, child.name, child);
        },
        mknod: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
        readdir: function (node)
        {
            var names = ['.', '..'];
            if (node.data.children)
                node.data.children.forEach(function (child) { names.push(child.name); });
            return names;
        },
        symlink: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
        rename: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
        unlink: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
        rmdir: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
    };

    var stream_ops = {
        open: function (stream)
        {
            // a write is refused where it starts: fopen(path, "wb") fails here, with EROFS, not at its first write
            if (stream.flags & (O_WRONLY | O_RDWR | O_CREAT | O_TRUNC | O_APPEND))
                throw new FS.ErrnoError(EROFS);
            if (FS.isDir(stream.node.mode))
                throw new FS.ErrnoError(EISDIR);
            stream.seekable = true;
        },
        close: function () {},
        llseek: function (stream, offset, whence)
        {
            var position = offset;
            if (whence === 1)
                position += stream.position;
            else if (whence === 2)
                position += stream.node.data.size;
            if (position < 0)
                throw new FS.ErrnoError(EINVAL);
            return position;
        },
        read: function (stream, buffer, offset, length, position)
        {
            var data = stream.node.data;
            if (position >= data.size || length === 0)
                return 0;
            var size = Math.min(length, data.size - position);
            var bytes = data.mod ? data.mod.subarray(position, position + size) : readAt(data, position, size);
            buffer.set(bytes, offset);
            return size;
        },
        write: function ()
        {
            throw new FS.ErrnoError(EROFS);
        },
    };

    var CHUNKFS = {
        mount: function (mount)
        {
            return createNode(null, '/', root);
        },
    };

    // the mount point itself: an empty folder in the memory file system, that the mount then covers
    try {
        FS.mkdirTree(mountpoint);
    } catch (error) {
        if (error.errno !== 20)  // EEXIST: it is there already
            throw error;
    }
    FS.mount(CHUNKFS, options, mountpoint);
    // called by the window layer under memory pressure: drop the cold packet cache but keep the most recent chunks, so
    // the game does not immediately re-fetch what it is streaming right now
    self.chunkfsTrimCache = function (keep)
    {
        if (keep === undefined)
            keep = 16;
        keep = Math.max(0, Math.min(keep, CHUNKS));
        while (chunkOrder.length > keep)
            chunks.delete(chunkOrder.shift());
    };

    // What the Lua streamer's prefetch needs for one asset path: an in-memory launcher mod (ready now), the OPFS
    // archive (local, ready now), or the archive chunk indices the page should fetch ahead of the game's sync read.
    self.webandreasChunkfsAssetInfo = function (path)
    {
        var parts = String(path).replace(/\\/g, '/').split('/');
        var node = root;
        for (var i = 0; i < parts.length; i++) {
            if (!parts[i])
                continue;
            if (!node.children)
                return null;
            node = node.children.get(parts[i].toLowerCase());
            if (!node)
                return null;
        }
        if (!node || node.dir)
            return null;
        if (node.mod)
            return {mod: true};
        if (opfs)
            return {opfs: true};
        var first = Math.floor(node.offset / CHUNK);
        var last = Math.floor((node.offset + Math.max(0, node.size - 1)) / CHUNK);
        var list = [];
        for (var c = first; c <= last; c++)
            list.push(c);
        return {chunks: list};
    };
    return stats;
}
