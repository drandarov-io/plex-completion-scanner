const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const defaults = require('./config.default.json');

function withDefaults(saved) {
    const result = structuredClone(defaults);
    for (const [key, value] of Object.entries(saved)) {
        if (Object.hasOwn(defaults, key)) {
            if (!value || typeof value !== 'object' || Array.isArray(value)) {
                throw new Error(`Invalid configuration section: ${key}`);
            }
            Object.assign(result[key], value);
        } else {
            result[key] = value;
        }
    }
    for (const [name, api] of Object.entries(defaults.apis)) {
        result.apis[name] = { ...api, ...saved.apis?.[name] };
    }
    return result;
}

class ConfigService {
    constructor() {
        this.ha = existsSync('/data/options.json');
        this.dataDir = this.ha ? '/data' : path.resolve(process.env.APP_DATA_DIR || path.join(__dirname, '../..'));
        const local = path.join(this.dataDir, 'config.local.json');
        this.configPath = this.ha || existsSync(local) ? local : path.join(this.dataDir, 'config.json');
        this.config = null;
        this.pending = Promise.resolve();
    }

    isHomeAssistant() {
        return this.ha;
    }

    // Serialize reloads with writes so a test cannot restore a stale snapshot.
    async exclusive(operation) {
        const previous = this.pending;
        let release;
        this.pending = new Promise(resolve => { release = resolve; });
        await previous;
        try {
            return await operation();
        } finally {
            release();
        }
    }

    async init(force = false) {
        if (this.config && !force) return this.config;
        return this.exclusive(async () => {
            if (this.config && !force) return this.config;
            await fs.mkdir(this.dataDir, { recursive: true, mode: 0o700 });
            let saved;
            try {
                saved = JSON.parse(await fs.readFile(this.configPath, 'utf8'));
            } catch (error) {
                if (error instanceof SyntaxError) {
                    // Parser messages can contain configuration values.
                    error.message = 'Invalid JSON in scanner configuration';
                    throw error;
                }
                if (error.code !== 'ENOENT' || this.config) throw error;
                saved = {};
                if (!this.ha) await this.write(withDefaults(saved));
            }

            const config = withDefaults(saved);
            if (this.ha) {
                const options = JSON.parse(await fs.readFile('/data/options.json', 'utf8'));
                config.plex = {
                    url: options.plex_url.trim(), token: options.plex_token.trim(),
                    libraryIds: options.library_ids || []
                };
                config.apis.tmdb.apiKey = options.tmdb_api_key || '';
                config.apis.thetvdb.apiKey = options.thetvdb_api_key || '';
                config.apis.thetvdb.pin = options.thetvdb_pin || '';
                config.server.host = '0.0.0.0';
            }
            this.config = config;
            return config;
        });
    }

    get(key) {
        if (!this.config) throw new Error('Configuration not initialized');
        return key.split('.').reduce((obj, part) => obj?.[part], this.config);
    }

    set(key, value) {
        const parts = key.split('.');
        const name = parts.pop();
        const target = parts.reduce((obj, part) => obj[part] ??= {}, this.config);
        target[name] = value;
    }

    async write(config) {
        // Supervisor owns Plex, TMDb and TheTVDB credentials in add-on mode.
        const data = this.ha ? { apis: { openai: config.apis.openai, omdb: config.apis.omdb } } : config;
        const temp = `${this.configPath}.${process.pid}.tmp`;
        await fs.writeFile(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
        await fs.rename(temp, this.configPath);
    }

    async updateApiConfigs(apis, sections = {}) {
        return this.exclusive(async () => {
            const next = structuredClone(this.config);
            for (const [name, fields] of Object.entries(apis)) {
                Object.assign(next.apis[name], fields);
            }
            for (const [name, fields] of Object.entries(sections)) {
                Object.assign(next[name], fields);
            }
            await this.write(next);
            this.config = next;
            return next.apis;
        });
    }

    async save() {
        await this.exclusive(() => this.write(this.config));
        return true;
    }

    getApiConfigs() {
        return this.get('apis');
    }

    hasApiKeys() {
        return Object.fromEntries(Object.entries(this.getApiConfigs()).map(([name, api]) =>
            [name, !!api.apiKey?.trim()]));
    }

    getFullConfig() {
        return structuredClone(this.config);
    }

    async reset() {
        await this.exclusive(() => this.write(defaults));
        return this.init(true);
    }
}

module.exports = new ConfigService();
