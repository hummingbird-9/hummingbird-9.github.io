  (() => {
    'use strict';

    const gameStore = window.HummingbirdGameStore;
    const offlineTools = window.HummingbirdGameOffline;
    const SITE_SETTINGS_KEY = gameStore.keys.sitePreferences;

    // fetches game files and covers from the 12 cloudflare pts
    const CDN_PART_ROOTS = Object.freeze(Array.from({ length: 12 }, (_, index) =>
      'https://cdn-pt' + (index + 1) + '.humming6ird-9.workers.dev/'
    ));
    const PROXY_GAME_ROOT = 'https://proxy-games.humming6ird-9.workers.dev/';
    const PROXY_GAMES_URL = PROXY_GAME_ROOT + '__games';
    const CDN_ASSET_PROXY_ROOT = 'https://cdn-games.humming6ird-9.workers.dev/cdn-asset/';
    const CATALOG_URLS = Object.freeze(['https://cdn-games.humming6ird-9.workers.dev/.cdn/games']);
    const PAGE_SIZE = 100;

    // hides repo folders that are not games
    const HIDDEN_GAME_FOLDERS = new Set(['cloudflare', 'PolyTrack  0.6.3 Ranked']);
    function isDisplayableGame(game) {
      return !!game && typeof game.folder === 'string' && !!game.folder &&
        !HIDDEN_GAME_FOLDERS.has(game.folder);
    }

    async function fetchProxyGames() {
      try {
        const response = await fetch(PROXY_GAMES_URL, {
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        });
        if (!response.ok) throw new Error('The proxy games list returned HTTP ' + response.status + '.');
        const data = await response.json();
        if (!data || !Array.isArray(data.games)) return [];
        return data.games.filter(entry => entry && entry.folder && entry.key).map(entry => {
          const prefix = typeof entry.prefix === 'string' ? entry.prefix : '/';
          const base = PROXY_GAME_ROOT + prefix.replace(/^\/+/, '');
          const proxyRoot = base.endsWith('/') ? base : base + '/';
          const title = typeof entry.title === 'string' && entry.title ? entry.title : entry.name || entry.folder;
          return {
            folder: entry.folder || entry.name || entry.key,
            title,
            htmlFiles: ['index.html'],
            coverPath: '',
            coverManifestKnown: true,
            coverUrl: proxyRoot + 'cover.png',
            proxyRoot,
            launchQuery: typeof entry.launchQuery === 'string' ? entry.launchQuery : '',
            searchText: [entry.name, entry.key, title, entry.folder].filter(Boolean).join(' ').toLowerCase()
          };
        });
      } catch (error) {
        console.warn('Could not load the proxy games list:', error);
        return [];
      }
    }

    function mergeProxyGames(list, proxyGames) {
      const proxyFolders = new Set(proxyGames.map(game => game.folder.toLowerCase()));
      const merged = (Array.isArray(list) ? list : []).filter(game => {
        if (!game || !game.folder || !proxyGames.length) return true;
        return !proxyFolders.has(game.folder.toLowerCase()) && !game.proxyWorker;
      });
      proxyGames.forEach(game => {
        if (!merged.some(item => item && item.folder.toLowerCase() === game.folder.toLowerCase())) merged.push(game);
      });
      return merged;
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
    const aboutBlankTabButton = document.getElementById('aboutBlankTabGame');
    const downloadMenuButton = document.getElementById('downloadGameMenuButton');
    const downloadMenu = document.getElementById('downloadGameMenu');
    const downloadMenuItems = Array.from(downloadMenu.querySelectorAll('[data-download-action]'));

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
    let sortMode = 'featured';
    const FEATURED_GAME_ORDER = ["20 Minutes Till Dawn", "Portal", "Eaglercraft 1.12.2 u3", "Eaglercraft 26.2", "Eaglercraft 1.8.8 u53", "Undertale", "Deltarune", "Ace Combat 3", "Undertale Yellow", "Hollow Knight", "Hollow Knight Silksong", "Celeste", "Cuphead", "Pizza Tower", "Pizza Tower Scoutdigo", "Fears To Fathom", "Sally Face", "R.E.P.O", "Yume Nikki", "Endoparasitic", "God's Flesh", "Side Effects", "Little Runmo", "Arthur's Nightmare", "Bad Parenting 1", "Wounded Summer Baby", "Happy Sheepies", "Sandboxels", "People Playground", "World Box", "Getting Over It with Bennett Foddy", "Jelly Mario", "Sandtris", "Raft", "Supermarket 3D", "Minecraft 1.21.4", "GTA-San-Andreas", "The Legend of Zelda Ocarina of Time", "The Legend of Zelda Majora's Mask", "Super Metroid Redux", "Pokemon Emerald", "Castlevania Aria of Sorrow", "DOOM", "Super Smash Flash", "Super Smash Bros Remix", "Ultimate Mortal Kombat 3", "Street Fighter 3 - 3rd Strike", "Counter Strike 1.6", "Five Nights at Freddys Ultimate Custom Night", "FNAF", "FNAF 2", "Granny", "Slender", "Baldi's Basics", "Bloons TD 5", "Moto X3M", "Run 3", "Slope", "Drift Hunters", "Madalin Stunt Cars 2", "Madalin Stunt Cars 3", "ClusterTruck", "Tunnel Rush", "Stick War Legacy", "Happy Wheels", "Riddle School", "Hobo 1", "Fancy Pants Adventure", "Papa's Freezeria", "Fireboy and Watergirl 2", "Bad Ice Cream", "Gun Mayhem", "Rooftop Snipers", "Duck Life", "Retro Bowl", "Basket Random", "Basketball Stars", "Monkey Mart", "Doodle Jump", "Crossy Road", "BitLife", "Fruit Ninja", "Gorilla Tag", "Mr. Mine", "Idle Breakout", "Suika Game", "Stickman Hook", "Time Shooter", "Swords and Souls", "Three Goblets", "War The Knights", "Stickman Golf", "Evowars.io", "Growden.io", "Krillion", "Wordle", "Escape Road 2", "Age of War"];
    const featuredRank = new Map(FEATURED_GAME_ORDER.map((folder, index) => [folder, index]));
    let activeGame = null;
    let activeHtml = 'index.html';
    let activeLoadToken = 0;
    let isLoading = false;
    let downloadBusy = false;
    const offlineGames = new Set();
    const gameFileListCache = new Map();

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
      // part 5 mirrors some covers, so try it last
      CDN_PART_ROOTS.forEach(root => {
        if (root !== PART5_ROOT && !roots.includes(root)) roots.push(root);
      });
      if (!roots.includes(PART5_ROOT)) roots.push(PART5_ROOT);
      return roots;
    }

    function proxyGameRoot(game) {
      return game && typeof game.proxyRoot === 'string' ? game.proxyRoot : '';
    }

    function gameFilesRoot(game) {
      return (game && game.resolvedCdnRoot) || partRoot(game && (game.cdnPart ?? game.cdn_part)) || CDN_PART_ROOTS[0];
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
      return partRoot(game.cdnPart ?? game.cdn_part) || CDN_PART_ROOTS[0];
    }

    function gameAssetUrl(game, relativePath) {
      const filePath = String(relativePath || '').split('/').filter(Boolean).join('/');
      const proxyRoot = proxyGameRoot(game);
      if (proxyRoot) return proxyRoot + encodePath(filePath);
      return gameFilesRoot(game) + encodePath(game.folder + '/' + filePath);
    }

    function cdnAssetProxyUrl(game, relativePath) {
      const filePath = String(relativePath || '').split('/').filter(Boolean).join('/');
      const match = /cdn-pt(1[0-2]|[1-9])\./i.exec(gameFilesRoot(game));
      const part = match ? match[1] : '1';
      return CDN_ASSET_PROXY_ROOT + 'pt' + part + '/' + encodePath(game.folder + '/' + filePath);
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
        if (sortMode === 'featured') {
          const aRank = featuredRank.has(a.folder) ? featuredRank.get(a.folder) : Infinity;
          const bRank = featuredRank.has(b.folder) ? featuredRank.get(b.folder) : Infinity;
          return (aRank - bRank) || a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' });
        }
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

      // a complete manifest with no cover path means there is no cover to request
      const declaredCoverPath = typeof game.coverPath === 'string' ? game.coverPath.trim() : '';
      const directCoverUrl = typeof game.coverUrl === 'string' ? game.coverUrl.trim() : '';
      const coverKnownMissing = !directCoverUrl && game.coverManifestKnown === true && !declaredCoverPath;
      if (coverKnownMissing) {
        addCoverPlaceholder();
      } else {
        // the cover manifest records the real cover filename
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
          // proxy game folders are not on the cdn pts
          if (!proxyGameRoot(game)) {
            gamePartRoots(game).forEach(root => coverCandidates.push({ url: root + encodePath(coverPath), root }));
          }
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
        if (coverCandidates.length) img.src = coverCandidates[nextCoverCandidate++].url;
        else addCoverPlaceholder();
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

    function mergeJoinedFiles(files) {
      const output = [];
      const joined = new Map();
      for (const item of Array.isArray(files) ? files : []) {
        if (!item || typeof item.path !== 'string') continue;
        const path = item.path.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!path) continue;
        const match = /^(.*)\.cfpages-part-\d+$/i.exec(path);
        if (!match) {
          output.push({ ...item, path });
          continue;
        }
        const canonical = match[1];
        const size = Number(item.size) || 0;
        const existing = joined.get(canonical);
        if (existing) existing.size += size;
        else {
          const entry = { ...item, path: canonical, size };
          joined.set(canonical, entry);
          output.push(entry);
        }
      }
      return output;
    }

    async function fetchGameFileList(game) {
      // part 5 has the file lists, so try it first
      await resolveGameRoot(game);
      const roots = [...new Set([PART5_ROOT, gameFilesRoot(game), ...gamePartRoots(game)])];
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
          return mergeJoinedFiles(data.files);
        } catch (error) {
          lastError = error && error.message ? error.message : String(error);
        }
      }
      throw new Error('Could not load ' + game.title + ' file list from the CDN (' + (lastError || 'no response') + ').');
    }

    async function getGameFiles(game) {
      if (Array.isArray(game.files) && game.files.length) return mergeJoinedFiles(game.files);
      const cached = gameFileListCache.get(game.folder);
      if (cached) return cached;
      const files = await fetchGameFileList(game);
      if (!files.length) throw new Error('No files were found in this game folder.');
      gameFileListCache.set(game.folder, files);
      return files;
    }

    async function fetchGameAssetBuffer(game, path) {
      const cleanPath = String(path || '').replace(/^\/+/, '');
      const candidates = [cdnAssetProxyUrl(game, cleanPath)];
      let lastError = null;
      for (const url of candidates) {
        try {
          const response = await fetch(url);
          if (!response.ok) {
            lastError = new Error('HTTP ' + response.status);
            continue;
          }
          return await response.arrayBuffer();
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError || new Error('Could not fetch ' + cleanPath);
    }

    function updateDownloadMenu() {
      const game = activeGame;
      const isProxy = !!(game && proxyGameRoot(game));
      const saved = !!(game && offlineGames.has(game.folder));
      const supported = !!(offlineTools && offlineTools.isSupported());
      for (const item of downloadMenuItems) {
        const action = item.dataset.downloadAction;
        if (action === 'zip' || action === 'single' || action === 'offline') {
          if (action === 'offline' && !supported) {
            item.disabled = true;
            item.title = 'This browser does not support IndexedDB offline play.';
          } else {
            item.disabled = !game || isProxy || downloadBusy;
            item.title = isProxy ? 'Downloads are not available for proxied games.' : '';
          }
        } else if (action === 'playOffline' || action === 'removeOffline') {
          item.hidden = !saved;
          item.disabled = !saved || downloadBusy;
        }
      }
      const saveItem = downloadMenu.querySelector('[data-download-action="offline"]');
      if (saveItem) saveItem.textContent = saved ? 'Update offline copy' : 'Save to IndexedDB (offline play)';
      downloadMenuButton.title = isProxy ? 'Downloads are not available for proxied games.' : '';
    }

    function setDownloadBusy(busy, label) {
      downloadBusy = busy;
      downloadMenuButton.disabled = busy;
      downloadMenuButton.textContent = busy ? (label || 'Working…') : 'Download game ▾';
      updateDownloadMenu();
    }

    function closeDownloadMenu() {
      downloadMenu.hidden = true;
      downloadMenuButton.setAttribute('aria-expanded', 'false');
    }

    function openDownloadMenu() {
      if (downloadBusy) return;
      updateDownloadMenu();
      downloadMenu.hidden = false;
      downloadMenuButton.setAttribute('aria-expanded', 'true');
    }

    async function downloadGame(game) {
      if (downloadBusy) return;
      setDownloadBusy(true, 'Preparing…');
      try {
        const files = (await getGameFiles(game)).slice();
        const JSZip = await loadZipLibrary();
        const zip = new JSZip();
        let completed = 0;
        let next = 0;
        const failed = [];
        downloadMenuButton.textContent = 'Preparing 0/' + files.length;
        async function worker() {
          while (next < files.length) {
            const index = next++;
            const item = files[index];
            try {
              const data = await fetchGameAssetBuffer(game, item.path);
              zip.file(item.path, data);
            } catch (error) {
              failed.push(item.path + ' (' + error.message + ')');
            }
            completed++;
            downloadMenuButton.textContent = 'Files ' + completed + '/' + files.length;
          }
        }
        await Promise.all(Array.from({ length: Math.min(5, files.length) }, () => worker()));
        if (failed.length) throw new Error(failed.length + ' file(s) could not be downloaded. First: ' + failed[0]);
        downloadMenuButton.textContent = 'Building ZIP…';
        const blob = await zip.generateAsync(
          { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } },
          progress => { downloadMenuButton.textContent = 'Zipping ' + Math.round(progress.percent) + '%'; }
        );
        offlineTools.downloadBlob(blob, offlineTools.safeFilename(game.folder) + '.zip');
        setStatus('Downloaded ' + game.title + ' (' + files.length + ' files).');
      } catch (error) {
        console.error('Game download failed:', error);
        alert('Could not download ' + game.title + ': ' + error.message);
      } finally {
        setDownloadBusy(false);
      }
    }

    async function downloadSingleFile(game) {
      if (downloadBusy) return;
      setDownloadBusy(true, 'Packing…');
      try {
        const files = await getGameFiles(game);
        const entry = htmlSelector.value || activeHtml || game.htmlFiles[0] || 'index.html';
        const baseUrl = gameFilesRoot(game) + encodePath(game.folder) + '/';
        const blob = await offlineTools.buildSingleFile({
          game,
          files,
          entryFile: entry,
          baseUrl,
          fetchFile: path => fetchGameAssetBuffer(game, path),
          onProgress: (done, total, phase) => {
            downloadMenuButton.textContent = phase + ' ' + done + '/' + total;
          }
        });
        offlineTools.downloadBlob(blob, offlineTools.safeFilename(game.folder) + '.html');
        setStatus('Downloaded ' + game.title + ' as one HTML file.');
      } catch (error) {
        console.error('Single-file game download failed:', error);
        alert('Could not pack ' + game.title + ' into one HTML file: ' + error.message);
      } finally {
        setDownloadBusy(false);
      }
    }

    async function saveOfflineGame(game) {
      if (downloadBusy) return;
      if (!offlineTools || !offlineTools.isSupported()) {
        alert('This browser does not support IndexedDB offline play.');
        return;
      }
      setDownloadBusy(true, 'Checking size…');
      try {
        const files = await getGameFiles(game);
        const totalBytes = files.reduce((sum, item) => sum + (Number(item && item.size) || 0), 0);
        if (totalBytes > 500 * 1024 * 1024) {
          const sizeGb = (totalBytes / 1024 / 1024 / 1024).toFixed(2);
          const ok = confirm(game.title + ' is about ' + sizeGb + ' GB. Saving it to IndexedDB may use a lot of disk space or fail. Continue?');
          if (!ok) return;
        }
        downloadMenuButton.textContent = 'Opening offline storage…';
        await offlineTools.ensureWorker();
        const result = await offlineTools.saveGame({
          game,
          files,
          fetchFile: path => fetchGameAssetBuffer(game, path),
          onProgress: (done, total) => {
            downloadMenuButton.textContent = 'Saving ' + done + '/' + total;
          }
        });
        offlineGames.add(game.folder);
        updateDownloadMenu();
        alert('Saved ' + game.title + ' for offline play (' + result.fileCount + ' files).');
        if (activeGame && activeGame.folder === game.folder && viewer.classList.contains('is-open')) loadActiveHtml();
      } catch (error) {
        console.error('Offline game save failed:', error);
        alert('Could not save ' + game.title + ' for offline play: ' + error.message);
      } finally {
        setDownloadBusy(false);
      }
    }

    async function removeOfflineCopy(game) {
      if (!confirm('Remove the offline copy of ' + game.title + ' from IndexedDB?')) return;
      setDownloadBusy(true, 'Removing offline copy…');
      try {
        await offlineTools.removeGame(game.folder);
        offlineGames.delete(game.folder);
        updateDownloadMenu();
        if (activeGame && activeGame.folder === game.folder && viewer.classList.contains('is-open')) loadActiveHtml();
        alert('Removed the offline copy of ' + game.title + '.');
      } catch (error) {
        console.error('Could not remove offline copy:', error);
        alert('Could not remove the offline copy of ' + game.title + ': ' + error.message);
      } finally {
        setDownloadBusy(false);
      }
    }

    function openOfflineGame(game) {
      if (!game || !offlineGames.has(game.folder)) return;
      const file = htmlSelector.value || activeHtml || game.htmlFiles[0] || 'index.html';
      const url = offlineTools.offlineUrl(game.folder, file);
      const popup = window.open('about:blank', '_blank');
      if (!popup) {
        setStatus('The browser blocked the new tab. Allow pop-ups for this site and try again.');
        return;
      }
      try { popup.opener = null; } catch (_) {}
      offlineTools.ensureWorker()
        .then(() => offlineTools.waitForController())
        .then(() => {
          try { popup.location.replace(url); } catch (_) {}
          recordRecentlyPlayed(game);
          setStatus('Opened offline copy of ' + game.title + '.');
        })
        .catch(error => {
          try { popup.close(); } catch (_) {}
          alert('Could not open the offline copy of ' + game.title + ': ' + error.message);
        });
    }

    async function runDownloadAction(action) {
      const game = activeGame;
      if (!game || downloadBusy) return;
      if (action === 'playOffline') { openOfflineGame(game); return; }
      if (action === 'removeOffline') { await removeOfflineCopy(game); return; }
      if (proxyGameRoot(game)) {
        alert('Downloads are not available for proxied games.');
        return;
      }
      if (action === 'zip') await downloadGame(game);
      else if (action === 'single') await downloadSingleFile(game);
      else if (action === 'offline') await saveOfflineGame(game);
    }

    async function loadGames(forceRefresh = false) {
      if (isLoading) return;
      isLoading = true;
      const cached = gameStore.readCatalogCache();
      const proxyGames = await fetchProxyGames();

      if (cached && Array.isArray(cached.games) && cached.games.length) {
        games = mergeProxyGames(cached.games.filter(isDisplayableGame), proxyGames);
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
        games = mergeProxyGames(catalogGames, proxyGames);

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
          games = mergeProxyGames(cached.games.filter(isDisplayableGame), proxyGames);
          applySearch();
          setStatus('Could not refresh the game catalog (' + error.message + '). Showing the saved game list; covers and game files still load from the CDN part Workers.');
          openGameFromAddress();
        } else {
          games = mergeProxyGames([], proxyGames);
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

    function isCrossOriginUrl(url) {
      try { return new URL(url, window.location.href).origin !== window.location.origin; }
      catch (_) { return false; }
    }

    function needsIsolation(game) {
      return !!(game && game.folder === 'Morrowind');
    }

    function setCredentiallessFor(frame, url, game) {
      const needsFallback = window.crossOriginIsolated && isCrossOriginUrl(url) && !needsIsolation(game);
      if (needsFallback) frame.setAttribute('credentialless', '');
      else frame.removeAttribute('credentialless');
    }

    function createGameFrame() {
      const oldFrame = document.getElementById('gameFrame');
      if (oldFrame) oldFrame.remove();
      const frame = document.createElement('iframe');
      frame.id = 'gameFrame';
      frame.title = activeGame ? activeGame.title : 'Selected game';
      frame.allow = 'cross-origin-isolated; autoplay; fullscreen; gamepad; hid; clipboard-read; clipboard-write';
      gameFrameContainer.appendChild(frame);
      return frame;
    }

    async function getGameTarget(game, file) {
      if (offlineTools && offlineGames.has(game.folder)) {
        try {
          await offlineTools.ensureWorker();
          await offlineTools.waitForController();
          return { url: offlineTools.offlineUrl(game.folder, file), offline: true };
        } catch (error) {
          console.warn('Could not use the offline copy of ' + game.title + ':', error);
        }
      }
      if (!proxyGameRoot(game)) await resolveGameRoot(game);
      let url;
      if (proxyGameRoot(game)) url = gameUrl(game, file);
      else if (gameAccessMode === 'anura') url = gameProxyPageUrl(game, file);
      else url = gameUrl(game, file);
      return { url, offline: false };
    }

    async function loadActiveHtml() {
      if (!activeGame) return;
      const game = activeGame;
      activeHtml = htmlSelector.value || 'index.html';
      updateGameAddress(game, activeHtml);
      const token = ++activeLoadToken;
      let target;
      try {
        target = await getGameTarget(game, activeHtml);
      } catch (error) {
        console.error('Could not resolve the game address:', error);
        return;
      }
      if (token !== activeLoadToken || activeGame !== game) return;
      viewerTitle.textContent = game.title + (target.offline ? ' · offline' : '');
      const frame = createGameFrame();
      setCredentiallessFor(frame, target.url, game);
      frame.src = target.url;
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
      // one history entry per page, not per game launch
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

    function navigateForIsolation(game, requestedFile) {
      const url = new URL(window.location.href);
      if (game) {
        url.searchParams.set('game', game.folder);
        if (requestedFile && requestedFile !== 'index.html') url.searchParams.set('file', requestedFile);
        else url.searchParams.delete('file');
      } else {
        url.searchParams.delete('game');
        url.searchParams.delete('file');
      }
      window.location.assign(url.pathname + url.search + url.hash);
    }

    async function openGame(game, requestedFile) {
      const requestedHtml = requestedFile && game.htmlFiles.includes(requestedFile)
        ? requestedFile
        : (game.htmlFiles[0] || 'index.html');

      // Morrowind needs SharedArrayBuffer, but other CDN games must load without the
      // isolated page so their browser storage is not temporary.
      if (needsIsolation(game) !== window.crossOriginIsolated) {
        navigateForIsolation(game, requestedHtml);
        return;
      }

      // external-launch entries open straight from their cdn url
      if (game.externalLaunch === true) {
        await resolveGameRoot(game);
        openGameTarget(
          gameAssetUrl(game, requestedHtml),
          game,
          'Opened ' + game.title + ' from the Part 5 CDN.'
        );
        return;
      }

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
      updateDownloadMenu();
      closeDownloadMenu();
      document.body.classList.add('game-viewer-open');
      window.HBMovingBackgrounds?.pause?.();
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      loadActiveHtml();
      document.getElementById('closeGame').focus();
    }

    async function openGameInNewTab() {
      if (!activeGame) return;
      const game = activeGame;
      const file = htmlSelector.value || activeHtml || 'index.html';
      try {
        const target = await getGameTarget(game, file);
        if (activeGame !== game) return;
        const successMessage = target.offline
          ? 'Opened offline copy of ' + game.title + ' in a new tab.'
          : proxyGameRoot(game)
            ? 'Opened ' + game.title + ' through its dedicated proxy worker.'
            : gameAccessMode === 'anura'
              ? 'Opened ' + game.title + ' in the Anura game proxy.'
              : 'Opened ' + game.title + ' directly from its CDN part.';
        openGameTarget(target.url, null, successMessage);
      } catch (error) {
        setStatus('Could not open ' + game.title + ': ' + error.message);
      }
    }

    function writeAboutBlankGame(popup, game, targetUrl) {
      const doc = popup.document;
      doc.documentElement.lang = 'en';
      doc.head.replaceChildren();
      const charset = doc.createElement('meta');
      charset.setAttribute('charset', 'utf-8');
      const viewport = doc.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width,initial-scale=1';
      const style = doc.createElement('style');
      style.textContent = 'html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#000}iframe{display:block;width:100%;height:100%;border:0;background:#000}';
      doc.head.append(charset, viewport, style);
      doc.title = game.title;
      doc.body.replaceChildren();
      const frame = doc.createElement('iframe');
      frame.title = game.title;
      frame.allow = 'autoplay; fullscreen; gamepad; hid; clipboard-read; clipboard-write';
      frame.setAttribute('allowfullscreen', '');
      let popupIsolated = false;
      try { popupIsolated = !!popup.crossOriginIsolated; } catch (_) {}
      if (popupIsolated && isCrossOriginUrl(targetUrl) && !needsIsolation(game)) frame.setAttribute('credentialless', '');
      frame.src = targetUrl;
      doc.body.appendChild(frame);
    }

    async function openGameInAboutBlankTab() {
      if (!activeGame) return;
      const game = activeGame;
      const file = htmlSelector.value || activeHtml || 'index.html';
      const popup = window.open('about:blank', '_blank');
      if (!popup) {
        setStatus('The browser blocked the new tab. Allow pop-ups for this site and try again.');
        return;
      }
      try {
        const target = await getGameTarget(game, file);
        if (popup.closed) return;
        writeAboutBlankGame(popup, game, target.url);
      } catch (error) {
        console.error('Could not open game in about:blank:', error);
        try {
          popup.document.title = game.title;
          popup.document.body.textContent = 'Could not open ' + game.title + ': ' + error.message;
        } catch (_) {}
      }
      try { popup.opener = null; } catch (_) {}
    }

    function closeGame() {
      if (window.crossOriginIsolated) {
        navigateForIsolation(null, null);
        return;
      }
      updateGameAddress(null);
      closeDownloadMenu();
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('game-viewer-open');
      document.body.style.overflow = '';
      activeGame = null;
      activeLoadToken++;
      updateDownloadMenu();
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

    // wait for typing to stop before filtering
    searchBar.addEventListener('input', () => {
      if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchDebounceTimer = null;
        runGameSearch();
      }, 500);
    });

    // enter and the search button skip the typing delay
    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      if (searchDebounceTimer !== null) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
      }
      runGameSearch();
    });
    sortSelect.addEventListener('change', () => {
      sortMode = sortSelect.value || 'featured';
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
    document.getElementById('aboutBlankGame').addEventListener('click', openGameInNewTab);
    aboutBlankTabButton.addEventListener('click', openGameInAboutBlankTab);
    downloadMenuButton.addEventListener('click', event => {
      event.stopPropagation();
      if (downloadMenu.hidden) openDownloadMenu();
      else closeDownloadMenu();
    });
    downloadMenu.addEventListener('click', event => {
      const item = event.target.closest('[data-download-action]');
      if (!item || item.disabled) return;
      event.stopPropagation();
      closeDownloadMenu();
      void runDownloadAction(item.dataset.downloadAction);
    });
    document.addEventListener('click', event => {
      if (!downloadMenu.hidden && !event.target.closest('.game-action-menu-wrap')) closeDownloadMenu();
    });
    viewer.addEventListener('click', event => { if (event.target === viewer) closeGame(); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !downloadMenu.hidden) {
        closeDownloadMenu();
        return;
      }
      if (event.key === 'Escape' && viewer.classList.contains('is-open')) closeGame();
    });

    async function loadOfflineState() {
      if (!offlineTools) return;
      try {
        const folders = await offlineTools.loadSavedFolders();
        folders.forEach(folder => offlineGames.add(folder));
        updateDownloadMenu();
        if (activeGame && viewer.classList.contains('is-open')) loadActiveHtml();
      } catch (error) {
        console.warn('Could not read offline games:', error);
      }
      try {
        await offlineTools.ensureWorker();
        await offlineTools.waitForController();
      } catch (error) {
        console.warn('Offline play is unavailable:', error);
      }
    }

    const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
    searchBar.value = initialQuery;
    activeSearchQuery = initialQuery.trim().toLowerCase();
    void loadOfflineState();
    loadGames(false);
  })();
