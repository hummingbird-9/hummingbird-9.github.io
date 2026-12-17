const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const storeSource = readFileSync(join(__dirname, '..', 'games-data-store.js'), 'utf8');

function createStore(initialEntries = {}, storageBlocked = false) {
  const values = new Map(Object.entries(initialEntries));
  const storage = {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    }
  };
  const window = {};

  Object.defineProperty(window, 'localStorage', {
    get() {
      if (storageBlocked) throw new Error('Storage access is blocked.');
      return storage;
    }
  });

  vm.runInNewContext(storeSource, { window });
  return { store: window.HummingbirdGameStore, values };
}

test('bookmarks discard malformed entries and retain unique folder names', () => {
  const { store } = createStore({
    'hummingbird-games-bookmarks-v1': JSON.stringify(['Portal', 42, 'Celeste', 'Portal', '', null])
  });

  assert.deepEqual([...store.readBookmarks()], ['Portal', 'Celeste']);
});

test('bookmark writes serialize only valid folder names', () => {
  const { store, values } = createStore();

  assert.equal(store.writeBookmarks(new Set(['Portal', 42, 'Celeste'])), true);
  assert.deepEqual(
    JSON.parse(values.get('hummingbird-games-bookmarks-v1')),
    ['Portal', 'Celeste']
  );
});

test('recent games stay unique, newest first, and capped at twenty entries', () => {
  const initialFolders = Array.from({ length: 25 }, (_, index) => `game-${index}`);
  const { store } = createStore({
    'hummingbird-games-recent-v1': JSON.stringify(initialFolders)
  });

  assert.deepEqual([...store.readRecentlyPlayed()], initialFolders.slice(0, 20));

  const updatedFolders = store.recordRecentlyPlayed('game-24');
  assert.deepEqual(
    [...updatedFolders],
    ['game-24', ...initialFolders.slice(0, 19)]
  );
});

test('recent-games preference accepts only an explicit boolean true', () => {
  const enabled = createStore({
    hummingbird_site_preferences_v1: JSON.stringify({ showRecentlyPlayed: true })
  });
  const disabled = createStore({
    hummingbird_site_preferences_v1: JSON.stringify({ showRecentlyPlayed: 'true' })
  });

  assert.equal(enabled.store.shouldShowRecentlyPlayed(), true);
  assert.equal(disabled.store.shouldShowRecentlyPlayed(), false);
});

test('access mode defaults to direct and stores only supported modes', () => {
  const { store, values } = createStore();

  assert.equal(store.readAccessMode(), 'direct');
  assert.equal(store.writeAccessMode('anura'), true);
  assert.equal(store.readAccessMode(), 'anura');
  assert.equal(store.writeAccessMode('unexpected'), true);
  assert.equal(store.readAccessMode(), 'direct');
  assert.equal(values.get('hummingbird-games-access-mode-v1'), 'direct');
});

test('catalog cache handles corrupted data and round-trips valid data', () => {
  const malformed = createStore({
    'hummingbird-games-catalog-v14-openkrillion-offline-part5': '{not-json'
  });
  assert.equal(malformed.store.readCatalogCache(), null);

  const { store, values } = createStore();
  const catalog = { savedAt: 123, games: [{ folder: 'Celeste' }] };

  assert.equal(store.writeCatalogCache(catalog), true);
  assert.deepEqual(
    JSON.parse(values.get('hummingbird-games-catalog-v14-openkrillion-offline-part5')),
    catalog
  );
});

test('blocked browser storage falls back safely without throwing', () => {
  const { store } = createStore({}, true);

  assert.deepEqual([...store.readBookmarks()], []);
  assert.deepEqual([...store.readRecentlyPlayed()], []);
  assert.equal(store.readAccessMode(), 'direct');
  assert.equal(store.writeAccessMode('anura'), false);
  assert.equal(store.writeCatalogCache({ games: [] }), false);
});
