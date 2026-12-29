const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const axios = require('axios');
const { libraryStatus, classifyLibraryError } = require('../src/infrastructure/services/LibraryStatus');
const PlexApiService = require('../src/infrastructure/services/PlexApiService');

const plex = { url: 'http://plex.lan:32400', token: 'synthetic-token' };

test('a library source is ready only when Plex or a local database is available', () => {
    assert.deepEqual(libraryStatus({ plex, sqliteAvailable: false }), { ready: true, mode: 'api', managed: false });
    assert.equal(libraryStatus({ plex: { url: '', token: '' }, sqliteAvailable: true }).mode, 'sqlite');
    assert.equal(libraryStatus({ plex: { url: '', token: '' }, sqliteAvailable: true }).ready, true);

    for (const missing of [{ url: '', token: '' }, { url: ' ', token: 'x' }, { url: plex.url, token: ' ' }, undefined]) {
        const status = libraryStatus({ plex: missing, sqliteAvailable: false });
        assert.equal(status.ready, false);
        assert.equal(status.code, 'not_configured');
        assert.match(status.error, /Settings/);
    }
    assert.match(libraryStatus({ plex: {}, managed: true }).error, /add-on configuration/);
});

test('Plex errors map to one actionable class with a matching HTTP status', async () => {
    const replies = [(_, res) => res.writeHead(401).end(), (_, res) => res.writeHead(404).end(),
        (_, res) => res.writeHead(503).end(), () => {}];
    const expected = [
        [401, 'invalid_credentials', /token/],
        [502, 'unreachable', /HTTP 404/],
        [502, 'unreachable', /HTTP 503/],
        [502, 'unreachable', /did not respond/]
    ];
    for (const [index, reply] of replies.entries()) {
        const server = http.createServer(reply).listen(0, '127.0.0.1');
        await once(server, 'listening');
        const error = await axios.get(`http://127.0.0.1:${server.address().port}/`, { timeout: 200, maxRedirects: 0 })
            .catch(caught => caught);
        server.closeAllConnections();
        server.close();
        const { status, code, message } = classifyLibraryError(error);
        assert.deepEqual([status, code], expected[index].slice(0, 2));
        assert.match(message, expected[index][2]);
    }

    const closed = http.createServer().listen(0, '127.0.0.1');
    await once(closed, 'listening');
    const { port } = closed.address();
    closed.close();
    await once(closed, 'close');
    const refused = classifyLibraryError(await axios.get(`http://127.0.0.1:${port}/`).catch(caught => caught));
    assert.equal(refused.code, 'unreachable');
    assert.match(refused.message, /Could not connect/);
});

test('missing configuration and unexpected failures stay separate from network problems', async () => {
    const service = new PlexApiService({ getPlexConfig: async () => ({ url: '', token: '' }) });
    const unconfigured = await service.getLibraries().catch(caught => caught);
    assert.deepEqual(
        [classifyLibraryError(unconfigured).code, classifyLibraryError(unconfigured).status], ['not_configured', 409]);

    const internal = classifyLibraryError(new TypeError('Cannot read properties of undefined'));
    assert.deepEqual([internal.code, internal.status], ['internal_error', 500]);
    assert.doesNotMatch(internal.message, /undefined/);
    assert.match(classifyLibraryError({ code: 'CERT_HAS_EXPIRED' }).message, /certificate/);
    assert.match(classifyLibraryError({ response: { status: 401 } }, { managed: true }).message, /add-on configuration/);
});
