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
  const scripts = ['global-utils.js', 'games-data-store.js', 'logo-games/index.js'];

  for (const path of scripts) {
    assert.doesNotThrow(
      () => new vm.Script(readProjectFile(path), { filename: path }),
      `${path} should parse`
    );
  }
});

test('inline game page scripts parse without syntax errors', () => {
  const html = readProjectFile('games.html');
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes, source]) => !/\bsrc\s*=/.test(attributes) && source.trim());

  assert.ok(inlineScripts.length > 0, 'games.html should contain an inline application script');

  inlineScripts.forEach(([, , source], index) => {
    assert.doesNotThrow(
      () => new vm.Script(source, { filename: `games.html:inline-${index + 1}` }),
      `games.html inline script ${index + 1} should parse`
    );
  });
});

test('game storage loads before the game page application', () => {
  const html = readProjectFile('games.html');
  const storageScriptIndex = html.indexOf('games-data-store.js');
  const applicationScriptIndex = html.indexOf('<script>');

  assert.ok(storageScriptIndex >= 0, 'games.html should load the storage module');
  assert.ok(applicationScriptIndex > storageScriptIndex, 'the storage module must load before the inline game application');
});

test('release history has balanced list markup', () => {
  const html = readProjectFile('index.html');

  assert.equal(html.includes('</ul> </ul>'), false);
  assert.equal((html.match(/<ul\b/g) || []).length, (html.match(/<\/ul>/g) || []).length);
});
