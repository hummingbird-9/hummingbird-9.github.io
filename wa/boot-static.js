'use strict';

/*
 * The browser build's bootstrap for a static, chunked host.  Same as boot.js,
 * except the game data is a static archive split into chunks (chunkfs.js) and
 * the wasm is read from that archive instead of fetched as its own file.
 *
 * The page creates it as `new Worker('boot-static.js?frames=3000')`, transfers
 * its <canvas> to it, and prints what it posts back.
 *
 * Emscripten's pthread workers run this same script (this worker's URL): they
 * import the module, which sets up its own message handler, and this script
 * must leave that handler alone.
 */

(function () {
    const isPthreadWorker = typeof self.name === 'string' && self.name.startsWith('em-pthread');

    const params = new URLSearchParams(self.location.search);
    const build = params.get('build') || '0';
    const frames = params.get('frames');
    const resolution = params.get('res') || '1280x720';
    const dataRoot = '/game';
    const userRoot = '/user';
    const dataBase = 'chunks';

    function post(message) { self.postMessage(message); }
    function say(text) { post({type: 'out', text: String(text)}); }

    function fetchManifest()
    {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', 'manifest.json?v=' + encodeURIComponent(build), false);
        xhr.send();
        if (xhr.status !== 200)
            throw new Error('the manifest: HTTP ' + xhr.status);
        return JSON.parse(xhr.responseText);
    }

    // /user is restored from the page's IndexedDB copy before main starts. The game's loop never yields, so IDBFS's
    // asynchronous writes cannot complete during play; index.html stores what this worker reports changed
    // (window_webgl.cpp's gtasa_sync_user_files) and hands it back on the next start instead.
    function mountUserFS(Module, userFiles)
    {
        const FS = Module.FS;
        try {
            FS.mkdir('/user');
        } catch (error) {
            if (error.errno !== 20)  // EEXIST
                post({type: 'out', text: 'user folder: mkdir failed: ' + error});
        }
        const files = userFiles || {};
        Module.userFiles = {};
        for (const path of Object.keys(files)) {
            const full = '/user/' + path;
            const slash = full.lastIndexOf('/');
            try {
                if (slash > '/user'.length)
                    FS.mkdirTree(full.slice(0, slash));
                FS.writeFile(full, new Uint8Array(files[path]));
                const stat = FS.stat(full);
                Module.userFiles[path] = stat.size + ':' + (stat.mtime ? stat.mtime.getTime() : 0);
            } catch (error) {
                post({type: 'out', text: 'user folder: restore ' + path + ' failed: ' + error});
            }
        }
        const restored = Object.keys(files).length;
        if (restored)
            post({type: 'out', text: 'user folder: restored ' + restored + (restored === 1 ? ' file' : ' files')});
    }

    // the page's canvas is the display: the module makes its WebGL 2 context on it
    async function start(canvas, audioRing, inputRing, framePixels, debugFlag, vsyncCounter, frameAck, userFiles, useOpfs, mods, assetStatus, chunkCache)
    {
        self.webandreasAssetStatus = assetStatus;
        self.webandreasChunkCache = chunkCache;
        canvas.addEventListener('webglcontextlost', (event) => {
            event.preventDefault();
            post({type: 'contextlost'});
        });
        canvas.addEventListener('webglcontextrestored', () => post({type: 'contextrestored'}));
        self.onerror = (event) => post({type: 'error', text: event.message || String(event)});
        const began = Date.now();
        let mounted = null;

        try {
            const manifest = fetchManifest();
            // The optional OPFS archive removes the network from every game read. Opening the synchronous handle must
            // happen here, in the dedicated worker; the page only installs the archive.
            let opfsHandle = null;
            if (useOpfs && navigator.storage && navigator.storage.getDirectory) {
                try {
                    const root = await navigator.storage.getDirectory();
                    const file = await root.getFileHandle('webandreas-archive.bin');
                    opfsHandle = await file.createSyncAccessHandle();
                    post({type: 'out', text: 'opfs: using the local game archive'});
                } catch (error) {
                    post({type: 'out', text: 'opfs: cannot open the archive; streaming (' + error + ')'});
                }
            }
            // the wasm travels as a manifest entry too, so no single static file is larger than a chunk
            const wasm = chunkfsReadFile(manifest, dataBase, '__gta_sa.wasm__', build, opfsHandle);
            // Emscripten 7's INCOMING_MODULE_JS_API does not include wasmBinary in this build; a blob URL through
            // locateFile feeds it the same bytes without a rebuild.
            const wasmURL = URL.createObjectURL(new Blob([wasm], {type: 'application/wasm'}));

            const env = {};
            if (params.get('play') === '1')
                env.GTASA_PORT_PLAY = '1';
            if (frames)
                env.GTASA_HEADLESS_FRAMES = frames;
            if (params.get('trace') === '1')
                env.GTASA_PORT_TRACE = '1';

            createGTASA({
                ENV: env,
                offscreenCanvas: canvas,
                // the wasm comes from the archive as a blob; any other module file keeps its normal relative URL
                locateFile: function (path) {
                    if (path.indexOf('.wasm') >= 0)
                        return wasmURL;
                    return path + '?v=' + encodeURIComponent(build);
                },
                audioRing: audioRing,
                inputRing: inputRing,
                framePixels: framePixels,
                debugFlag: debugFlag,
                vsyncCounter: vsyncCounter,
                frameAck: frameAck,
                arguments: ['--data', dataRoot, '--user', userRoot]
                    .concat(frames ? ['--frames', frames] : [])
                    .concat(params.get('play') === '1' ? ['--play'] : [])
                    .concat(params.get('skipcutscenes') === '1' ? ['--skipcutscenes'] : [])
                    .concat(['--res', resolution])
                    .concat(params.get('trace') === '1' ? ['--trace'] : []),
                preRun: [function (Module) {
                    mountUserFS(Module, userFiles);
                    mounted = mountChunkFS(Module.FS, dataRoot, {url: dataBase, manifest: manifest, opfsHandle: opfsHandle,
                                                          mods: mods || {}});
                    post({type: 'mount', files: mounted.files});
                }],
                print: say,
                printErr: say,
                onExit: (code) => {
                    if (opfsHandle) { try { opfsHandle.close(); } catch (error) {} opfsHandle = null; }
                    post({type: 'exit', code, stats: mounted, seconds: (Date.now() - began) / 1000});
                },
                onAbort: (what) => {
                    if (opfsHandle) { try { opfsHandle.close(); } catch (error) {} opfsHandle = null; }
                    post({type: 'abort', text: String(what)});
                },
            }).catch((error) => post({type: 'error', text: (error && error.stack) || String(error)}));
        } catch (error) {
            post({type: 'error', text: (error && error.stack) || String(error)});
        }
    }

    if (isPthreadWorker) {
        // one of the runtime's threads: the module has to be in before the runtime's first message
        importScripts('gta_sa.js?v=' + encodeURIComponent(build));
    } else {
        // the page's worker: the module is imported when the canvas arrives, and the game starts from there
        self.onmessage = (event) => {
            if (event.data && event.data.canvas) {
                self.onmessage = null;
                importScripts('gta_sa.js?v=' + encodeURIComponent(build),
                              'chunkfs.js?v=' + encodeURIComponent(build));
                start(event.data.canvas, event.data.audioRing, event.data.inputRing, event.data.framePixels,
                      event.data.debugFlag, event.data.vsyncCounter, event.data.frameAck, event.data.savedUser,
                      event.data.opfs, event.data.mods, event.data.assetStatus, event.data.chunkCache)
                    .catch((error) => post({type: 'error', text: (error && error.stack) || String(error)}));
            }
        };
    }
})();
