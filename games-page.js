  (() => {
    'use strict';

    const gameStore = window.HummingbirdGameStore;
    const SITE_SETTINGS_KEY = gameStore.keys.sitePreferences;

    // Game files and covers come from the 12 CDN part Workers. The legacy CDN is
    // kept only as a fallback for shared catalog and file-list metadata.
    const LEGACY_GAME_FILES_ROOT = 'https://cdn.humming6ird-9.workers.dev/';
    const CDN_PART_ROOTS = Object.freeze(Array.from({ length: 12 }, (_, index) =>
      'https://cdn-pt' + (index + 1) + '.humming6ird-9.workers.dev/'
    ));
    // Dedicated isolated origins for games that need a game-specific proxy.
    const PROXY_GAME_WORKERS = Object.freeze({
      krillion: 'https://proxy-games.humming6ird-9.workers.dev/',
      'fiftieth-floor': 'https://proxy-games.humming6ird-9.workers.dev/fiftieth-floor/'
    });
    const PROXY_GAME_COVERS = Object.freeze({
      Krillion: 'https://proxy-games.humming6ird-9.workers.dev/og.png',
      'Fiftieth Floor': 'https://proxy-games.humming6ird-9.workers.dev/fiftieth-floor/media/fiftieth-floor-list-en-v1.jpg'
    });
    const CATALOG_URLS = Object.freeze([
      'https://raw.githubusercontent.com/hummingbird-9/games/main/.cdn/catalog.json',
      LEGACY_GAME_FILES_ROOT + '.cdn/catalog.json'
    ]);
    const PAGE_SIZE = 100;

    // Do not show repository infrastructure as a playable game, even from an old saved catalog.
    const HIDDEN_GAME_FOLDERS = new Set(['cloudflare', 'PolyTrack  0.6.3 Ranked']);
    function isDisplayableGame(game) {
      return !!game && typeof game.folder === 'string' && !!game.folder &&
        !HIDDEN_GAME_FOLDERS.has(game.folder);
    }

    const BUILT_IN_GAMES = Object.freeze([
      Object.freeze({
        folder: 'Fiftieth Floor',
        title: 'The Last Elevator',
        htmlFiles: ['index.html'],
        coverPath: '',
        coverManifestKnown: true,
        coverUrl: 'https://proxy-games.humming6ird-9.workers.dev/fiftieth-floor/media/fiftieth-floor-list-en-v1.jpg',
        proxyWorker: 'fiftieth-floor',
        launchQuery: '?lang=en',
        searchText: 'fiftieth floor the last elevator'
      })
    ]);

    function mergeBuiltInGames(list) {
      const merged = Array.isArray(list) ? list.slice() : [];
      BUILT_IN_GAMES.forEach(game => {
        if (!merged.some(item => item && item.folder === game.folder)) merged.push({ ...game });
      });
      return merged.map(game => {
        const coverUrl = game && PROXY_GAME_COVERS[game.folder];
        return coverUrl ? { ...game, coverPath: '', coverUrl, coverManifestKnown: true } : game;
      });
    }

    const container = document.getElementById('container');
    const searchBar = document.getElementById('searchBar');
    const statusElement = document.getElementById('gamesStatus');
    const totalElement = document.getElementById('gamesTotal');
    const htmlSelector = document.getElementById('htmlSelector');
    const viewer = document.getElementById('gameViewer');
    const viewerTitle = document.getElementById('gameViewerTitle');
    const gameFrameContainer = document.getElementById('gameFrameWrap');
    const sortSelect = document.getElementById('gamesSort');
    const searchForm = document.getElementById('gameSearchForm');
    const pagination = document.getElementById('gamesPagination');
    const loadMoreButton = document.getElementById('loadMoreGames');
    const paginationStatus = document.getElementById('gamesPaginationStatus');
    const gameAccessModeSelect = document.getElementById('gameAccessMode');

    let gameAccessMode = gameStore.readAccessMode();
    if (gameAccessModeSelect) gameAccessModeSelect.value = gameAccessMode;

    let games = [];
    let visibleGames = [];
    let currentLimit = PAGE_SIZE;
    let bookmarks = loadBookmarks();
    let recentlyPlayed = loadRecentlyPlayed();
    let showRecentlyPlayedGames = loadShowRecentlyPlayedSetting();
    let activeSearchQuery = '';
    let restoredGameFromAddress = false;
    let sortMode = 'az';
    let activeGame = null;
    let activeHtml = 'index.html';
    let activeLoadToken = 0;
    let isLoading = false;

    function encodePath(path) {
      return String(path).split('/').map(part => encodeURIComponent(part)).join('/');
    }

    function partRoot(rawPart) {
      const part = Number(String(rawPart == null ? '' : rawPart).replace(/^pt/i, ''));
      return Number.isInteger(part) && part >= 1 && part <= CDN_PART_ROOTS.length
        ? CDN_PART_ROOTS[part - 1]
        : '';
    }

    const PART5_ROOT = CDN_PART_ROOTS[4];
    const resolvedGameRoots = new Map();

    function gamePartRoots(game) {
      const roots = [];
      [game && game.cdnPart, game && game.cdn_part, game && game.coverPart, game && game.cover_part].forEach(key => {
        const root = partRoot(key);
        if (root && !roots.includes(root)) roots.push(root);
      });
      // Part 5 also mirrors some covers, so try the other parts before it.
      CDN_PART_ROOTS.forEach(root => {
        if (root !== PART5_ROOT && !roots.includes(root)) roots.push(root);
      });
      if (!roots.includes(PART5_ROOT)) roots.push(PART5_ROOT);
      return roots;
    }

    function proxyGameRoot(game) {
      const workerKey = game && typeof game.proxyWorker === 'string' ? game.proxyWorker : '';
      return PROXY_GAME_WORKERS[workerKey] || '';
    }

    function gameFilesRoot(game) {
      return (game && game.resolvedCdnRoot) || partRoot(game && (game.cdnPart ?? game.cdn_part)) || LEGACY_GAME_FILES_ROOT;
    }

    function probeRootWithCover(game) {
      return new Promise(resolve => {
        const declaredCoverPath = typeof game.coverPath === 'string' ? game.coverPath.trim() : '';
        if (!declaredCoverPath) { resolve(''); return; }
        const coverPath = game.folder + '/' + declaredCoverPath;
        const roots = gamePartRoots(game);
        let index = 0;
        const tryNext = () => {
          if (index >= roots.length) { resolve(''); return; }
          const root = roots[index++];
          const img = new Image();
          img.onload = () => resolve(root);
          img.onerror = tryNext;
          img.src = root + encodePath(coverPath);
        };
        tryNext();
      });
    }

    async function resolveGameRoot(game) {
      if (!game || !game.folder || proxyGameRoot(game)) return '';
      const cached = resolvedGameRoots.get(game.folder);
      if (cached) {
        game.resolvedCdnRoot = cached;
        return cached;
      }
      const coverRoot = await probeRootWithCover(game);
      if (coverRoot) {
        resolvedGameRoots.set(game.folder, coverRoot);
        game.resolvedCdnRoot = coverRoot;
        return coverRoot;
      }
      const entry = Array.isArray(game.htmlFiles) && game.htmlFiles[0] ? game.htmlFiles[0] : 'index.html';
      for (const root of gamePartRoots(game)) {
        try {
          const response = await fetch(root + encodePath(game.folder + '/' + entry), {
            method: 'HEAD',
            cache: 'no-store'
          });
          if (response.ok) {
            resolvedGameRoots.set(game.folder, root);
            game.resolvedCdnRoot = root;
            return root;
          }
        } catch (_) {}
      }
      return partRoot(game.cdnPart ?? game.cdn_part) || LEGACY_GAME_FILES_ROOT;
    }

    function gameAssetUrl(game, relativePath) {
      const filePath = String(relativePath || '').split('/').filter(Boolean).join('/');
      const proxyRoot = proxyGameRoot(game);
      if (proxyRoot) return proxyRoot + encodePath(filePath);
      return gameFilesRoot(game) + encodePath(game.folder + '/' + filePath);
    }

    const GAME_PROXY_LAUNCH_PREFIX = 'hummingbird-gameproxy-launch-v1:';

    function saveGameProxyLaunch(game, file) {
      try {
        localStorage.setItem(GAME_PROXY_LAUNCH_PREFIX + game.folder, JSON.stringify({
          folder: game.folder,
          title: game.title,
          root: gameFilesRoot(game)
        }));
      } catch (error) {
        console.warn('Could not save the local game-proxy launch address:', error);
      }
    }

    function gameProxyPageUrl(game, file) {
      const page = new URL('proxy/GameProxy/', window.location.href);
      const selectedFile = file || 'index.html';
      saveGameProxyLaunch(game, selectedFile);
      page.search = '?' + encodeURIComponent(game.folder) +
        (selectedFile !== 'index.html' ? '&file=' + encodeURIComponent(selectedFile) : '');
      return page.href;
    }

    function openGameTarget(target, game, successMessage) {
      const popup = window.open(target, '_blank');
      if (!popup) {
        setStatus('The browser blocked the new tab. Allow pop-ups for this site and try again.');
        return false;
      }
      try { popup.opener = null; } catch (_) {}
      if (game) recordRecentlyPlayed(game);
      if (successMessage) setStatus(successMessage);
      return true;
    }

    function gameUrl(game, htmlFile) {
      const file = htmlFile || 'index.html';
      const proxyRoot = proxyGameRoot(game);
      if (proxyRoot) {
        const url = proxyRoot + (file === 'index.html' ? '' : encodePath(file));
        return file === 'index.html' && typeof game.launchQuery === 'string' ? url + game.launchQuery : url;
      }
      const url = gameAssetUrl(game, file);

      if (file === 'index.html') {
        const entryVersions = {
          'Among Us': 'amongus-direct-2',
          'Kindergarten 1': 'kindergarten-1-progress-1',
          'Kindergarten 2': 'kindergarten-2-progress-1',
          'Kindergarten 3': 'kindergarten-3-progress-1'
        };
        if (entryVersions[game.folder]) return url + '?v=' + entryVersions[game.folder];
      }
      return url;
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      })[character]);
    }

    function humanizeFolder(folder) {
      return folder
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b([a-z])/g, letter => letter.toUpperCase());
    }

    function updateSearchUrl() {
      const url = new URL(window.location.href);
      const query = activeSearchQuery;
      if (query) url.searchParams.set('q', query);
      else url.searchParams.delete('q');
      window.history.replaceState({ ...(window.history.state || {}), activeGame: activeGame ? activeGame.folder : null }, '', url.pathname + url.search + url.hash);
    }

    function loadBookmarks() {
      return gameStore.readBookmarks();
    }

    function saveBookmarks() {
      if (!gameStore.writeBookmarks(bookmarks)) {
        console.warn('Could not save game bookmarks.');
        setStatus('Bookmarks could not be saved. Check your browser storage settings.');
      }
    }

    function loadRecentlyPlayed() {
      return gameStore.readRecentlyPlayed();
    }

    function loadShowRecentlyPlayedSetting() {
      return gameStore.shouldShowRecentlyPlayed();
    }

    function recordRecentlyPlayed(game) {
      recentlyPlayed = gameStore.recordRecentlyPlayed(game.folder);
    }

    function updateBookmarkButton(button, game) {
      const saved = bookmarks.has(game.folder);
      button.classList.toggle('is-bookmarked', saved);
      button.setAttribute('aria-pressed', saved ? 'true' : 'false');
      button.setAttribute('aria-label', (saved ? 'Remove bookmark for ' : 'Bookmark ') + game.title);
      button.title = saved ? 'Remove bookmark' : 'Bookmark game';
      button.textContent = saved ? '★' : '☆';
    }

    function toggleBookmark(game, button) {
      if (bookmarks.has(game.folder)) bookmarks.delete(game.folder);
      else bookmarks.add(game.folder);
      saveBookmarks();
      updateBookmarkButton(button, game);
      applySearch();
    }


    function updateTotals() {
      const shown = Math.min(currentLimit, visibleGames.length);
      totalElement.textContent = `${visibleGames.length} matching games`;
      pagination.hidden = visibleGames.length <= shown;
      paginationStatus.textContent = `Showing ${shown} of ${visibleGames.length}. Only ${PAGE_SIZE} cards are added at a time.`;
      loadMoreButton.textContent = `Load ${Math.min(PAGE_SIZE, visibleGames.length - shown)} more`;
    }

    function applySearch() {
      currentLimit = PAGE_SIZE;
      const query = activeSearchQuery;
      visibleGames = games.filter(game =>
        !query || game.searchText.includes(query)
      );
      visibleGames.sort((a, b) => {
        if (sortMode === 'za') return b.title.localeCompare(a.title, undefined, { numeric: true, sensitivity: 'base' });
        if (sortMode === 'recent') {
          const aIndex = recentlyPlayed.indexOf(a.folder);
          const bIndex = recentlyPlayed.indexOf(b.folder);
          return (aIndex < 0 ? Infinity : aIndex) - (bIndex < 0 ? Infinity : bIndex) ||
            a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' });
        }
        return a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' });
      });
      renderGames();
      updateSearchUrl();
    }

    function makeCard(game) {
      const card = document.createElement('article');
      card.className = 'game-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'group');
      card.setAttribute('aria-label', 'Play ' + game.title);

      const thumbnail = document.createElement('div');
      thumbnail.className = 'game-thumbnail-wrap';
      const addCoverPlaceholder = () => {
        if (thumbnail.querySelector('.game-thumbnail-placeholder')) return;
        const fallback = document.createElement('div');
        fallback.className = 'game-thumbnail-placeholder';
        fallback.textContent = game.title.slice(0, 1).toUpperCase();
        thumbnail.prepend(fallback);
      };

      // An empty path in a complete manifest means this game has no cover.
      // Show the letter placeholder directly instead of requesting a known-missing cover.png.
      const declaredCoverPath = typeof game.coverPath === 'string' ? game.coverPath.trim() : '';
      const directCoverUrl = typeof game.coverUrl === 'string' ? game.coverUrl.trim() : '';
      const coverKnownMissing = !directCoverUrl && game.coverManifestKnown === true && !declaredCoverPath;
      if (coverKnownMissing) {
        addCoverPlaceholder();
      } else {
        // Use the exact cover filename recorded in the CDN catalog (for example, cover.webp).
        const img = document.createElement('img');
        img.className = 'game-thumbnail';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = game.title + ' cover';
        const coverCandidates = [];
        if (directCoverUrl) {
          coverCandidates.push({ url: directCoverUrl, root: '' });
        } else {
          const coverPath = game.folder + '/' + (declaredCoverPath || 'cover.png');
          // Look for the cover in every CDN part Worker, starting with the catalog's part.
          // Skip the part Workers for dedicated proxy games because their folders are not uploaded there.
          if (!proxyGameRoot(game)) {
            gamePartRoots(game).forEach(root => coverCandidates.push({ url: root + encodePath(coverPath), root }));
          }
          // Fallback for covers that are not in a part Worker, such as proxy-game covers.
          coverCandidates.push({ url: LEGACY_GAME_FILES_ROOT + encodePath(coverPath), root: '' });
          // Last-resort direct source for covers in the public Games repo.
          coverCandidates.push({ url: 'https://raw.githubusercontent.com/hummingbird-9/games/main/' + encodePath(coverPath), root: '' });
        }

        let nextCoverCandidate = 0;
        img.onload = () => {
          const loaded = coverCandidates.find(candidate => candidate.url === img.getAttribute('src'));
          if (loaded && loaded.root && !resolvedGameRoots.has(game.folder)) {
            resolvedGameRoots.set(game.folder, loaded.root);
            game.resolvedCdnRoot = loaded.root;
          }
        };
        img.onerror = () => {
          if (nextCoverCandidate < coverCandidates.length) {
            img.src = coverCandidates[nextCoverCandidate++].url;
            return;
          }
          img.remove();
          addCoverPlaceholder();
        };
        thumbnail.appendChild(img);
        img.src = coverCandidates[nextCoverCandidate++].url;
      }

      const bookmarkButton = document.createElement('button');
      bookmarkButton.type = 'button';
      bookmarkButton.className = 'game-bookmark-btn';
      bookmarkButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        toggleBookmark(game, bookmarkButton);
      });
      updateBookmarkButton(bookmarkButton, game);
      card.appendChild(bookmarkButton);
      card.appendChild(thumbnail);

      const heading = document.createElement('h3');
      heading.textContent = game.title;
      card.appendChild(heading);

      if (game.htmlFiles.length > 1) {
        const description = document.createElement('p');
        description.textContent = game.htmlFiles.length + ' HTML files';
        card.appendChild(description);
      }

      const folder = document.createElement('span');
      folder.className = 'game-folder-name';
      folder.textContent = game.folder + '/';
      card.appendChild(folder);

      card.addEventListener('click', event => {
        if (event.target.closest('.game-bookmark-btn')) return;
        openGame(game);
      });
      card.addEventListener('keydown', event => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openGame(game);
        }
      });
      return card;
    }

    function renderGames() {
      container.replaceChildren();
      const fragment = document.createDocumentFragment();
      const bookmarked = visibleGames.filter(game => bookmarks.has(game.folder));
      const pageGames = visibleGames.slice(0, currentLimit);

      if (bookmarked.length) {
        const heading = document.createElement('h2');
        heading.className = 'games-group-heading';
        heading.textContent = 'Bookmarked games';
        fragment.appendChild(heading);
        bookmarked.slice(0, currentLimit).forEach(game => fragment.appendChild(makeCard(game)));
      }
      const recentGames = showRecentlyPlayedGames
        ? visibleGames.filter(game => recentlyPlayed.includes(game.folder)).slice(0, 8)
        : [];
      if (recentGames.length) {
        const heading = document.createElement('h2');
        heading.className = 'games-group-heading';
        heading.textContent = 'Recently played';
        fragment.appendChild(heading);
        recentGames.forEach(game => fragment.appendChild(makeCard(game)));
      }
      if (pageGames.length) {
        const heading = document.createElement('h2');
        heading.className = 'games-group-heading';
        heading.textContent = 'All games';
        fragment.appendChild(heading);
        pageGames.forEach(game => fragment.appendChild(makeCard(game)));
      }
      if (!visibleGames.length) {
        const empty = document.createElement('p');
        empty.id = 'gamesEmpty';
        empty.textContent = games.length
          ? 'No games match that search.'
          : 'No game folders containing an index.html were found.';
        fragment.appendChild(empty);
      }
      container.appendChild(fragment);
      updateTotals();
      if (!games.length) totalElement.textContent = '';
    }

    function setStatus(message) {
      statusElement.textContent = message;
      statusElement.hidden = !message;
    }


    let zipLibraryPromise = null;
    function loadZipLibrary() {
      if (window.JSZip) return Promise.resolve(window.JSZip);
      if (!zipLibraryPromise) {
        zipLibraryPromise = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
          script.onload = () => window.JSZip ? resolve(window.JSZip) : reject(new Error('ZIP library did not initialize.'));
          script.onerror = () => reject(new Error('Could not load the ZIP library. Check your connection and try again.'));
          document.head.appendChild(script);
        });
      }
      return zipLibraryPromise;
    }

    async function fetchGameFileList(game) {
      // Part Workers serve game files; Part 5 serves file-list metadata. Try every
      // part Worker, then the legacy control endpoint.
      await resolveGameRoot(game);
      const roots = [...new Set([gameFilesRoot(game), ...gamePartRoots(game), LEGACY_GAME_FILES_ROOT])];
      let lastError = '';
      for (const root of roots) {
        try {
          const response = await fetch(root + '.cdn/file-list/' + encodeURIComponent(game.folder), {
            headers: { Accept: 'application/json' },
            cache: 'no-store'
          });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const data = await response.json();
          if (!data || !Array.isArray(data.files)) throw new Error('unexpected file list');
          return data.files;
        } catch (error) {
          lastError = error && error.message ? error.message : String(error);
        }
      }
      throw new Error('Could not load ' + game.title + ' file list from the CDN (' + (lastError || 'no response') + ').');
    }

    async function downloadGame(game, button) {
      const originalLabel = button.textContent;
      button.disabled = true;
      try {
        await resolveGameRoot(game);
        if (!Array.isArray(game.files) || !game.files.length) game.files = await fetchGameFileList(game);
        if (!game.files.length) throw new Error('No files were found in this game folder.');
        const JSZip = await loadZipLibrary();
        const zip = new JSZip();
        const files = game.files.slice();
        let completed = 0;
        let next = 0;
        let failed = [];
        button.textContent = 'Preparing 0/' + files.length;
        async function worker() {
          while (next < files.length) {
            const index = next++;
            const item = files[index];
            try {
              const response = await fetch(gameAssetUrl(game, item.path));
              if (!response.ok) throw new Error('HTTP ' + response.status);
              const data = await response.arrayBuffer();
              zip.file(item.path, data);
            } catch (error) {
              failed.push(item.path + ' (' + error.message + ')');
            }
            completed++;
            button.textContent = 'Files ' + completed + '/' + files.length;
          }
        }
        await Promise.all(Array.from({ length: Math.min(5, files.length) }, () => worker()));
        if (failed.length) throw new Error(failed.length + ' file(s) could not be downloaded. First: ' + failed[0]);
        button.textContent = 'Building ZIP…';
        const blob = await zip.generateAsync(
          { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } },
          progress => { button.textContent = 'Zipping ' + Math.round(progress.percent) + '%'; }
        );
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = game.folder.replace(/[^a-z0-9._-]+/gi, '-') + '.zip';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatus('Downloaded ' + game.title + ' (' + files.length + ' files).');
      } catch (error) {
        console.error('Game download failed:', error);
        alert('Could not download ' + game.title + ': ' + error.message);
      } finally {
        // Do not retain this game's full file tree after the one-shot ZIP operation.
        delete game.files;
        button.disabled = false;
        button.textContent = originalLabel;
      }
    }

    async function loadGames(forceRefresh = false) {
      if (isLoading) return;
      isLoading = true;
      const cached = gameStore.readCatalogCache();

      if (cached && Array.isArray(cached.games) && cached.games.length) {
        games = mergeBuiltInGames(cached.games.filter(isDisplayableGame));
        applySearch();
      }

      setStatus('Loading the game catalog…');
      if (!cached || !Array.isArray(cached.games)) totalElement.textContent = 'Loading…';
      try {
        let data = null;
        let lastCatalogError = null;
        for (const catalogUrl of CATALOG_URLS) {
          try {
            const response = await fetch(catalogUrl, {
              headers: { Accept: 'application/json' },
              cache: 'no-store'
            });
            if (!response.ok) throw new Error('The game catalog returned HTTP ' + response.status + '.');
            const parsed = await response.json();
            if (!parsed || !Array.isArray(parsed.games)) {
              throw new Error('The game catalog did not contain a valid game list.');
            }
            data = parsed;
            break;
          } catch (error) {
            lastCatalogError = error;
          }
        }
        if (!data) throw lastCatalogError || new Error('The game catalog is unavailable.');

        const catalogGames = data.games
          .filter(isDisplayableGame)
          .map(game => {
            const title = typeof game.title === 'string' && game.title
              ? game.title : humanizeFolder(game.folder);
            return {
              ...game,
              title,
              htmlFiles: Array.isArray(game.htmlFiles) && game.htmlFiles.length
                ? game.htmlFiles : ['index.html'],
              coverPath: typeof game.coverPath === 'string' ? game.coverPath : '',
              coverManifestKnown: game.coverManifestKnown === true,
              searchText: typeof game.searchText === 'string'
                ? game.searchText.toLowerCase()
                : (game.folder + ' ' + title).toLowerCase()
            };
          });
        games = mergeBuiltInGames(catalogGames);

        const compactGames = catalogGames.map(({ files, ...game }) => game);
        if (!gameStore.writeCatalogCache({ savedAt: Date.now(), games: compactGames })) {
          console.warn('Game list loaded, but could not cache it.');
        }

        applySearch();
        setStatus('');
        openGameFromAddress();
      } catch (error) {
        console.error('Game catalog load failed:', error);
        if (cached && Array.isArray(cached.games) && cached.games.length) {
          games = mergeBuiltInGames(cached.games.filter(isDisplayableGame));
          applySearch();
          setStatus('Could not refresh the game catalog (' + error.message + '). Showing the saved game list; covers and game files still load from the CDN part Workers.');
          openGameFromAddress();
        } else {
          games = mergeBuiltInGames([]);
          applySearch();
          renderGames();
          setStatus('Could not load the game catalog: ' + error.message);
        }
      } finally {
        isLoading = false;
      }
    }

    function setHtmlChoices(game) {
      htmlSelector.replaceChildren();
      game.htmlFiles.forEach(file => {
        const option = document.createElement('option');
        option.value = file;
        option.textContent = file;
        htmlSelector.appendChild(option);
      });
      htmlSelector.disabled = false;
      htmlSelector.title = game.htmlFiles.length > 1
        ? 'Choose which HTML file to play for this game'
        : 'This game has one entry point: index.html';
      htmlSelector.value = game.htmlFiles[0] || 'index.html';
    }

    function createGameFrame() {
      const oldFrame = document.getElementById('gameFrame');
      if (oldFrame) oldFrame.remove();
      const frame = document.createElement('iframe');
      frame.id = 'gameFrame';
      frame.title = activeGame ? activeGame.title : 'Selected game';
      frame.allow = 'autoplay; fullscreen; gamepad; hid; clipboard-read; clipboard-write';
      gameFrameContainer.appendChild(frame);
      return frame;
    }

    async function loadActiveHtml() {
      if (!activeGame) return;
      const game = activeGame;
      activeHtml = htmlSelector.value || 'index.html';
      updateGameAddress(game, activeHtml);
      const token = ++activeLoadToken;
      if (!proxyGameRoot(game)) await resolveGameRoot(game);
      if (token !== activeLoadToken || activeGame !== game) return;
      const frame = createGameFrame();

      // Anura mode uses a dedicated, game-only player page with Scramjet handling
      // every game request over wss://anura.pro/. It keeps this same player surface.
      // Direct mode loads the game's real URL, preserving relative assets and workers.
      frame.src = proxyGameRoot(game)
        ? gameUrl(game, activeHtml)
        : gameAccessMode === 'anura'
          ? gameProxyPageUrl(game, activeHtml)
          : gameUrl(game, activeHtml);
    }

    function updateGameAddress(game, htmlFile) {
      const url = new URL(window.location.href);
      if (game) {
        url.searchParams.set('game', game.folder);
        if (htmlFile && htmlFile !== 'index.html') url.searchParams.set('file', htmlFile);
        else url.searchParams.delete('file');
      } else {
        url.searchParams.delete('game');
        url.searchParams.delete('file');
      }
      // Keep one history entry for the page instead of pushing every game launch.
      window.history.replaceState({ ...(window.history.state || {}), activeGame: game ? game.folder : null }, '', url.pathname + url.search + url.hash);
    }

    function openGameFromAddress() {
      if (restoredGameFromAddress) return;
      const params = new URLSearchParams(window.location.search);
      const folder = params.get('game');
      if (!folder) return;
      const game = games.find(item => item.folder === folder);
      if (!game) return;
      restoredGameFromAddress = true;
      openGame(game, params.get('file'));
    }

    async function openGame(game, requestedFile) {
      const requestedHtml = requestedFile && game.htmlFiles.includes(requestedFile)
        ? requestedFile
        : (game.htmlFiles[0] || 'index.html');

      // Legacy external-launch entries continue to use their prepared CDN route.
      if (game.externalLaunch === true) {
        await resolveGameRoot(game);
        openGameTarget(
          gameAssetUrl(game, requestedHtml),
          game,
          'Opened ' + game.title + ' from the Part 5 CDN.'
        );
        return;
      }

      // OpenMW needs cross-origin isolation, so keep Morrowind as a direct top-level CDN launch.
      if (game.folder === 'Morrowind') {
        await resolveGameRoot(game);
        const targetFile = requestedHtml === 'index.html' ? 'launcher.html' : requestedHtml;
        openGameTarget(gameAssetUrl(game, targetFile), game, 'Morrowind opened directly from its CDN part.');
        return;
      }

      // Both access modes use the same in-page game player; only the source frame changes.
      recordRecentlyPlayed(game);
      activeGame = game;
      activeHtml = requestedHtml;
      viewerTitle.textContent = game.title;
      setHtmlChoices(game);
      if (requestedFile && game.htmlFiles.includes(requestedFile)) {
        htmlSelector.value = requestedFile;
        activeHtml = requestedFile;
      }
      updateGameAddress(game, activeHtml);
      applySearch();
      document.body.classList.add('game-viewer-open');
      window.HBMovingBackgrounds?.pause?.();
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      loadActiveHtml();
      document.getElementById('closeGame').focus();
    }

    async function openGameInAboutBlank() {
      if (!activeGame) return;
      const game = activeGame;
      const file = htmlSelector.value || activeHtml || 'index.html';
      if (!proxyGameRoot(game)) await resolveGameRoot(game);
      if (activeGame !== game) return;
      // A new Anura tab uses the dedicated game-only proxy player, never the HummingProxy browser UI.
      const target = proxyGameRoot(game)
        ? gameUrl(game, file)
        : gameAccessMode === 'anura'
          ? gameProxyPageUrl(game, file)
          : gameUrl(game, file);
      const successMessage = proxyGameRoot(game)
        ? 'Opened ' + game.title + ' through its dedicated proxy worker.'
        : gameAccessMode === 'anura'
          ? 'Opened ' + game.title + ' in the Anura game proxy.'
          : 'Opened ' + game.title + ' directly from its CDN part.';
      openGameTarget(target, null, successMessage);
    }

    function closeGame() {
      updateGameAddress(null);
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('game-viewer-open');
      document.body.style.overflow = '';
      activeGame = null;
      activeLoadToken++;
      const frame = document.getElementById('gameFrame');
      if (frame) {
        frame.src = 'about:blank';
        frame.remove();
      }
      htmlSelector.replaceChildren();
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'HTML file — open a game first';
      htmlSelector.appendChild(option);
      htmlSelector.disabled = true;
      htmlSelector.title = 'Choose a game first';
      window.HBMovingBackgrounds?.resume?.();
    }


    if (gameAccessModeSelect) {
      gameAccessModeSelect.addEventListener('change', () => {
        gameAccessMode = gameAccessModeSelect.value === 'anura' ? 'anura' : 'direct';
        gameStore.writeAccessMode(gameAccessMode);
        if (activeGame) loadActiveHtml();
      });
    }

    document.getElementById('refreshGames').addEventListener('click', () => loadGames(true));
    let searchDebounceTimer = null;

    function runGameSearch() {
      activeSearchQuery = searchBar.value.trim().toLowerCase();
      applySearch();
    }

    // Search automatically half a second after the user stops typing.
    searchBar.addEventListener('input', () => {
      if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchDebounceTimer = null;
        runGameSearch();
      }, 500);
    });

    // Keep Enter and the Search button as immediate-submit shortcuts.
    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      if (searchDebounceTimer !== null) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
      }
      runGameSearch();
    });
    sortSelect.addEventListener('change', () => {
      sortMode = sortSelect.value;
      applySearch();
    });
    function syncRecentGamesPreference() {
      const nextValue = loadShowRecentlyPlayedSetting();
      if (nextValue === showRecentlyPlayedGames) return;
      showRecentlyPlayedGames = nextValue;
      renderGames();
    }
    window.addEventListener('hummingbird-settings-updated', event => {
      showRecentlyPlayedGames = event.detail?.showRecentlyPlayed === true;
      renderGames();
    });
    window.addEventListener('storage', event => {
      if (event.key === SITE_SETTINGS_KEY) syncRecentGamesPreference();
    });
    searchBar.addEventListener('keydown', event => {
      if (event.key === 'Escape' && searchBar.value) {
        searchBar.value = '';
        if (searchDebounceTimer !== null) {
          clearTimeout(searchDebounceTimer);
          searchDebounceTimer = null;
        }
        activeSearchQuery = '';
        applySearch();
      }
    });
    document.addEventListener('keydown', event => {
      const target = event.target;
      const editing = target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (event.key === '/' && !editing && !viewer.classList.contains('is-open')) {
        event.preventDefault();
        searchBar.focus();
      }
    });
    let autoLoadBusy = false;
    let scrollCheckFrame = 0;

    function loadNextGamesPage() {
      if (autoLoadBusy || currentLimit >= visibleGames.length) return;
      autoLoadBusy = true;
      currentLimit = Math.min(currentLimit + PAGE_SIZE, visibleGames.length);
      renderGames();
      requestAnimationFrame(() => {
        autoLoadBusy = false;
        checkGamesBottom();
      });
    }

    function checkGamesBottom() {
      if (scrollCheckFrame) return;
      scrollCheckFrame = requestAnimationFrame(() => {
        scrollCheckFrame = 0;
        if (autoLoadBusy || pagination.hidden || currentLimit >= visibleGames.length) return;
        const documentHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        );
        const distanceToBottom = documentHeight - (window.scrollY + window.innerHeight);
        if (distanceToBottom <= 100) loadNextGamesPage();
      });
    }

    loadMoreButton.addEventListener('click', loadNextGamesPage);
    window.addEventListener('scroll', checkGamesBottom, { passive: true });
    window.addEventListener('resize', checkGamesBottom);
    htmlSelector.addEventListener('change', loadActiveHtml);
    document.getElementById('closeGame').addEventListener('click', closeGame);
    document.getElementById('aboutBlankGame').addEventListener('click', openGameInAboutBlank);
    document.getElementById('downloadActiveGame').addEventListener('click', event => {
      if (activeGame) downloadGame(activeGame, event.currentTarget);
    });
    viewer.addEventListener('click', event => { if (event.target === viewer) closeGame(); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && viewer.classList.contains('is-open')) closeGame();
    });

    const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
    searchBar.value = initialQuery;
    activeSearchQuery = initialQuery.trim().toLowerCase();
    loadGames(false);
  })();
