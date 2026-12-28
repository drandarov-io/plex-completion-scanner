const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const axios = require('axios');

const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'scanner-'));
process.env.APP_DATA_DIR = dir;
process.env.OPENAI_API_KEY = 'synthetic';
const config = require('../src/config/ConfigService');
const providers = require('../src/infrastructure/services/TvApiService');
let server;
let base;

before(async () => {
    assert.equal(config.dataDir, dir);
    await config.init();
    const app = express();
    app.use(express.json(), require('../src/presentation/routes/settings')({ resetClient() {} }));
    server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');
    base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
    server?.close();
    fs.rmSync(dir, { recursive: true });
});

function post(body, endpoint = '/settings') {
    return fetch(base + endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
}

test('key rotation persists, omission preserves the PIN and neither values nor fragments return', async () => {
    const updates = [
        { thetvdb: 'synthetic-one', thetvdbPin: 'synthetic-pin' },
        { thetvdb: 'synthetic-two' },
        { tmdb: 'abcd'.repeat(8) },
        { thetvdbPin: 'second-pin' }
    ];
    for (const update of updates) {
        assert.equal((await post(update)).status, 200);
        await config.init(true);
        assert.equal(config.get('apis.thetvdb.pin'), update === updates.at(-1) ? 'second-pin' : 'synthetic-pin');
    }
    assert.equal(config.get('apis.thetvdb.apiKey'), 'synthetic-two');
    if (process.platform !== 'win32') assert.equal(fs.statSync(config.configPath).mode & 0o777, 0o600);
    const data = await (await fetch(base + '/settings?full=true')).json();
    assert.deepEqual(data.settings.thetvdb, { configured: true, pinConfigured: true });
    assert.doesNotMatch(JSON.stringify(data), /synthetic|second-pin|abcd/);
    const bad = await post({ tmdb: 'synthetic-bad' });
    assert.equal(bad.status, 400);
    assert.doesNotMatch(await bad.text(), /synthetic/);
});

test('Plex URL changes require their own token and tests stay on the configured server', async t => {
    const url = 'http://plex.lan:32400';
    assert.equal((await post({ plex: { url, token: 'synthetic' } })).status, 200);
    assert.equal((await post({ plex: { url: 'https://other.lan' } })).status, 400);
    const get = t.mock.method(axios, 'get', async () => ({ data: { MediaContainer: { friendlyName: 'Fixture' } } }));
    assert.equal((await post({ url: 'https://other.lan', token: 'dummy' }, '/plex/test')).status, 400);
    assert.equal((await post({ url, token: 'dummy' }, '/plex/test')).status, 200);
    assert.equal(get.mock.callCount(), 1);
    assert.equal(get.mock.calls[0].arguments[1].maxRedirects, 0);
});

test('provider tests reload the same file, including externally changed keys', async t => {
    const changed = config.getFullConfig();
    changed.apis.tmdb.apiKey = 'ef01'.repeat(8);
    fs.writeFileSync(config.configPath, JSON.stringify(changed));
    const get = t.mock.method(axios, 'get', async () => ({ data: { id: 1396 } }));
    t.mock.method(axios, 'post', async () => ({ data: {} }));
    assert.equal((await fetch(base + '/test-apis')).status, 200);
    assert.equal(get.mock.calls[0].arguments[1].params.api_key, changed.apis.tmdb.apiKey);
});

test('OpenAI requires permission and a key for both verification and fallback', async t => {
    const OpenAI = require('openai');
    const call = t.mock.method(OpenAI.Chat.Completions.prototype, 'create', async () => ({
        choices: [{ message: { content: '{"totalSeasons":1,"totalEpisodes":1}' } }]
    }));
    t.mock.method(require('../src/infrastructure/services/RateLimiter'), 'throttle', (_, fn) => fn());
    t.mock.method(axios, 'get', async () => ({ data: { results: [], data: [] } }));
    t.mock.method(axios, 'post', async () => ({ data: { data: { token: 'synthetic' } } }));
    const cache = path.join(dir, 'api-cache');
    fs.mkdirSync(cache, { recursive: true });
    const entry = { title: 'Demo', totalSeasons: 1, totalEpisodes: 1, hasEpisodeList: true, sourceIds: { tvdb: 1, imdb: null } };
    await config.updateApiConfigs({ openai: { apiKey: 'synthetic', enabled: true } });
    for (const count of [0, 1, 2]) {
        const title = `Demo${count}`;
        for (const source of ['tmdb', 'thetvdb'].slice(0, count)) {
            const key = `${source}-${title.toLowerCase()}-2000`;
            fs.writeFileSync(path.join(cache, `${key}.json`), JSON.stringify({ timestamp: Date.now(), data: entry }));
        }
        const result = await providers.verifySeriesMetadata(title, 2000, false);
        assert.equal(result.sources.length, count);
        assert.equal(result.verified, count === 2);
        await providers.analyzeSeries({ title, year: 2000 }, { useMultipleApis: true, useOpenAI: false });
    }
    assert.equal(call.mock.callCount(), 0);
    await providers.verifySeriesMetadata('Demo1', 2000);
    assert.equal(call.mock.callCount(), 1);
    await config.updateApiConfigs({ openai: { enabled: false } });
    await providers.analyzeSeries({ title: 'Demo0' }, { useOpenAI: true });
    await config.updateApiConfigs({ openai: { enabled: true, apiKey: '' } });
    await providers.verifySeriesMetadata('Demo0', 2000, true);
    assert.equal(call.mock.callCount(), 1);
});
