const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = (file) => readFileSync(file, 'utf8');
const lock = JSON.parse(read('package-lock.json'));
const { version } = require('../package.json');

// .github/scripts/bump-version.mjs writes the same version to all of these files.
test('every file that carries the app version agrees with package.json', () => {
    assert.equal(lock.version, version);
    assert.equal(lock.packages[''].version, version);
    assert.equal(read('home-assistant/config.yaml').match(/^version: "(.+)"$/m)[1], version);
    assert.equal(JSON.parse(read('custom_components/plex_completion_scanner/manifest.json')).version, version);
    assert.equal(read('custom_components/plex_completion_scanner/sensor.py').match(/"sw_version": "(.+)"/)[1], version);
    assert.match(read('home-assistant/CHANGELOG.md'), new RegExp(`^## ${version.replaceAll('.', '\\.')}$`, 'm'));
});
