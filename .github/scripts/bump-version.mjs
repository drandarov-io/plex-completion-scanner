// Writes a new version into every file that carries one and adds the changelog entry.
// Usage: node .github/scripts/bump-version.mjs <major.minor.patch> < release-notes.md
import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
    throw new Error('Usage: bump-version.mjs <major.minor.patch> < release-notes.md');
}
const notes = readFileSync(0, 'utf8').trim();

const files = [
    ['package.json', /^( {2}"version": ")[^"]+/m],
    ['package-lock.json', /^( {2}"version": ")[^"]+/m],
    ['package-lock.json', /("packages": \{\s+"": \{[^}]*?"version": ")[^"]+/],
    ['home-assistant/config.yaml', /^(version: ")[^"]+/m],
    ['custom_components/plex_completion_scanner/manifest.json', /^( {2}"version": ")[^"]+/m],
    ['custom_components/plex_completion_scanner/sensor.py', /("sw_version": ")[^"]+/],
    ['home-assistant/CHANGELOG.md', /^# Changelog\r?\n\r?\n/, (heading) => `${heading}## ${version}\n\n${notes}\n\n`]
];

for (const [file, pattern, replacement = `$1${version}`] of files) {
    const before = readFileSync(file, 'utf8');
    const after = before.replace(pattern, replacement);
    if (after === before) throw new Error(`${file} was not changed by pattern ${pattern}`);
    writeFileSync(file, after);
}
