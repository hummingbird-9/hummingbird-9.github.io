const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const repositoryRoot = join(__dirname, '..');

function readProjectFile(path) {
  return readFileSync(join(repositoryRoot, path), 'utf8');
}

test('shared browser scripts parse without syntax errors', () => {
  const scripts = ['global-utils.js', 'games-data-store.js', 'games-page.js', 'logo-games/index.js'];

  for (const path of scripts) {
    assert.doesNotThrow(
      () => new vm.Script(readProjectFile(path), { filename: path }),
      `${path} should parse`
    );
  }
});

test('game page loads storage and shared utilities before its controller', () => {
  const html = readProjectFile('games.html');
  const storageScriptIndex = html.indexOf('games-data-store.js');
  const sharedUtilitiesIndex = html.indexOf('global-utils.js');
  const applicationScriptIndex = html.indexOf('games-page.js');

  assert.ok(storageScriptIndex >= 0, 'games.html should load the storage module');
  assert.ok(sharedUtilitiesIndex > storageScriptIndex, 'shared utilities should load after the storage module');
  assert.ok(applicationScriptIndex > sharedUtilitiesIndex, 'the game controller should load after its dependencies');
  assert.equal(html.includes('<script>'), false, 'the game controller should not be embedded in the page markup');
});

test('release history has balanced list markup', () => {
  const html = readProjectFile('index.html');

  assert.equal(html.includes('</ul> </ul>'), false);
  assert.equal((html.match(/<ul\b/g) || []).length, (html.match(/<\/ul>/g) || []).length);
});
