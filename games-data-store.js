(() => {
  'use strict';

  const storageKeys = Object.freeze({
    catalogCache: 'hummingbird-games-catalog-v16-krillion-embedded-proxy-cover',
    accessMode: 'hummingbird-games-access-mode-v1',
    bookmarks: 'hummingbird-games-bookmarks-v1',
    recentlyPlayed: 'hummingbird-games-recent-v1',
    sitePreferences: 'hummingbird_site_preferences_v1'
  });

  function getStorage() {
    try {
      return window.localStorage;
    } catch (_) {
      return null;
    }
  }

  function readValue(key) {
    try {
      return getStorage()?.getItem(key) ?? null;
    } catch (_) {
      return null;
    }
  }

  function writeValue(key, value) {
    try {
      const storage = getStorage();
      if (!storage) return false;
      storage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function readJson(key, fallback) {
    const serialized = readValue(key);
    if (serialized === null) return fallback;
    try {
      return JSON.parse(serialized);
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      return writeValue(key, JSON.stringify(value));
    } catch (_) {
      return false;
    }
  }

  function normalizeFolders(value, limit = Number.POSITIVE_INFINITY) {
    if (!Array.isArray(value)) return [];

    const folders = [];
    const seen = new Set();

    for (const folder of value) {
      if (typeof folder !== 'string' || !folder.trim() || seen.has(folder)) continue;
      seen.add(folder);
      folders.push(folder);
      if (folders.length >= limit) break;
    }

    return folders;
  }

  function readBookmarks() {
    return new Set(normalizeFolders(readJson(storageKeys.bookmarks, [])));
  }

  function writeBookmarks(bookmarkedFolders) {
    let values;

    try {
      values = Array.from(bookmarkedFolders || []);
    } catch (_) {
      return false;
    }

    return writeJson(storageKeys.bookmarks, normalizeFolders(values));
  }

  function readRecentlyPlayed() {
    return normalizeFolders(readJson(storageKeys.recentlyPlayed, []), 20);
  }

  function writeRecentlyPlayed(recentFolders) {
    return writeJson(storageKeys.recentlyPlayed, normalizeFolders(recentFolders, 20));
  }

  function recordRecentlyPlayed(folder) {
    if (typeof folder !== 'string' || !folder.trim()) return readRecentlyPlayed();

    const updatedFolders = [
      folder,
      ...readRecentlyPlayed().filter(savedFolder => savedFolder !== folder)
    ].slice(0, 20);

    writeRecentlyPlayed(updatedFolders);
    return updatedFolders;
  }

  function shouldShowRecentlyPlayed() {
    const preferences = readJson(storageKeys.sitePreferences, {});
    return !!preferences && preferences.showRecentlyPlayed === true;
  }

  function readAccessMode() {
    return readValue(storageKeys.accessMode) === 'anura' ? 'anura' : 'direct';
  }

  function writeAccessMode(mode) {
    return writeValue(storageKeys.accessMode, mode === 'anura' ? 'anura' : 'direct');
  }

  const gameStore = Object.freeze({
    keys: Object.freeze({
      sitePreferences: storageKeys.sitePreferences
    }),
    readBookmarks,
    writeBookmarks,
    readRecentlyPlayed,
    writeRecentlyPlayed,
    recordRecentlyPlayed,
    shouldShowRecentlyPlayed,
    readAccessMode,
    writeAccessMode,
    readCatalogCache: () => readJson(storageKeys.catalogCache, null),
    writeCatalogCache: catalog => writeJson(storageKeys.catalogCache, catalog)
  });

  Object.defineProperty(window, 'HummingbirdGameStore', {
    configurable: false,
    enumerable: false,
    value: gameStore,
    writable: false
  });
})();
