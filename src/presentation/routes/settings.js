const express = require('express');
const config = require('../../config/ConfigService');
const providers = require('../../infrastructure/services/TvApiService');
const { validateApiKeys } = require('../middleware/validators');

function plexUrl(value) {
    if (!URL.canParse(value)) return null;
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || /^169\.254\.|^metadata\.google\.internal\.?$|^\[fe[89ab]/i.test(url.hostname)) {
        return null;
    }
    return url.href.replace(/\/+$/, '');
}

module.exports = function settings(plex) {
    const router = express.Router();

    router.get('/settings', (req, res) => {
        const settings = Object.fromEntries(Object.entries(config.hasApiKeys()).map(([name, configured]) =>
            [name, { configured }]));
        settings.openai.enabled = config.get('apis.openai.enabled') === true;
        settings.thetvdb.pinConfigured = !!config.get('apis.thetvdb.pin');
        res.json({
            success: true, settings, managed: config.isHomeAssistant(),
            plex: { configured: !!(config.get('plex.url') && config.get('plex.token')) }
        });
    });

    router.post('/settings', validateApiKeys, async (req, res) => {
        const { tmdb, thetvdb, thetvdbPin, omdb, openai, openaiEnabled, database } = req.body;
        if (config.isHomeAssistant() && (req.body.plex || database || tmdb || thetvdb || thetvdbPin)) {
            return res.status(400).json({ error: 'Change these settings in Home Assistant.' });
        }
        const apis = {};
        const sections = {};
        for (const [name, apiKey] of Object.entries({ tmdb, thetvdb, omdb, openai })) {
            if (apiKey) apis[name] = { apiKey };
        }
        if (thetvdbPin) {
            if (!thetvdb && !config.get('apis.thetvdb.apiKey')) {
                return res.status(400).json({ error: 'Set a TheTVDB key before adding a PIN.' });
            }
            (apis.thetvdb ??= {}).pin = thetvdbPin;
        }
        if (openaiEnabled !== undefined) (apis.openai ??= {}).enabled = openaiEnabled;
        if (database?.customPath !== undefined) {
            if (database.customPath && !database.customPath.endsWith('.db')) {
                return res.status(400).json({ error: 'Expected a Plex .db file.' });
            }
            sections.database = { customPath: database.customPath };
        }

        // Never redirect a previously stored token to a new destination.
        if (req.body.plex) {
            const { url, token } = req.body.plex;
            const target = plexUrl(url || config.get('plex.url'));
            if (!target || !token) {
                return res.status(400).json({ error: 'Provide a valid Plex URL and a new token.' });
            }
            sections.plex = { url: target, token };
        }
        if (!Object.keys(apis).length && !Object.keys(sections).length) {
            return res.status(400).json({ error: 'No settings to update.' });
        }
        try {
            await config.updateApiConfigs(apis, sections);
            if (apis.thetvdb) providers.invalidateThetvdbToken();
            if (sections.plex) plex.resetClient();
            res.json({ success: true });
        } catch (error) {
            console.error('Settings write failed:', error.code || error.name);
            res.status(500).json({ error: 'Failed to save settings.' });
        }
    });

    router.get('/test-apis', async (req, res) => {
        try {
            await config.init(true);
            plex.resetClient();
            const results = {
                tmdb: (await providers.testTmdbApi()).success,
                thetvdb: (await providers.testThetvdbApi()).success,
                openai: (await providers.testOpenAiApi()).success
            };
            res.json({ success: true, results });
        } catch (error) {
            console.error('Configuration reload failed:', error.code || error.name);
            res.status(500).json({ error: 'Failed to reload settings.' });
        }
    });

    router.post('/plex/test', async (req, res) => {
        const target = plexUrl(req.body.url);
        const saved = plexUrl(config.get('plex.url'));
        if (!target || typeof req.body.token !== 'string' || !req.body.token || (saved && target !== saved)) {
            return res.status(400).json({ success: false, error: 'Invalid Plex target or token.' });
        }
        try {
            const { data } = await require('axios').get(`${target}/`, {
                headers: { Accept: 'application/json', 'X-Plex-Token': req.body.token },
                timeout: 10000, maxRedirects: 0, maxContentLength: 5 * 1024 * 1024
            });
            const server = data.MediaContainer;
            res.json({ success: true, serverName: server.friendlyName || server.machineIdentifier, version: server.version });
        } catch (error) {
            res.status(502).json({ success: false, error: error.response?.status === 401 ? 'Invalid token' : 'Plex connection failed' });
        }
    });
    return router;
};
