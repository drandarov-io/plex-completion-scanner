# Installation and configuration

## Standalone

Use a supported Node.js release satisfying `>=22.13`. Run these commands from a terminal:

```sh
git clone https://github.com/drandarov-io/plex-completion-scanner.git
cd plex-completion-scanner
npm ci
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000) and follow the [user guide](GUIDE.md#connect-your-library). On Windows the browser opens automatically. For development, `npm run dev` watches the server and serves Vite without opening a browser.

The first launch creates `config.json` from [defaults](../src/config/config.default.json). If `config.local.json` already exists, it takes precedence. Set `APP_DATA_DIR` to move configuration, provider caches, usage statistics and analysis results to a writable directory outside the checkout. Protect this directory and any backups.

### Plex

In Settings, enter the server URL, for example `http://localhost:32400`, and a [Plex token](https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/). A configured URL selects the read-only HTTP API. Changing the URL requires entering a token again. In a container, use a Plex address reachable from inside that container.

### Metadata

| Provider | Setup |
| --- | --- |
| [TMDb](https://www.themoviedb.org/settings/api) | Use a v3 API key for episode lists and provider links. |
| [TheTVDB](https://thetvdb.com/api-information) | Use a v4 key and a subscriber PIN if required. Replacing just the key keeps the PIN. |
| [OMDb](https://www.omdbapi.com/apikey.aspx) | Optional supplementary metadata. |
| [OpenAI](https://platform.openai.com/api-keys) | Optional fallback and verification. Enabling it can send series metadata to OpenAI and incur charges. |

Save changes before testing. Blank inputs leave existing values unchanged. The settings API reports which credentials are configured without returning their values. Use **Test saved APIs** to reload saved provider settings.

OpenAI requires both a saved key and the enable switch (`apis.openai.enabled`). An omitted request setting follows that switch on the scanner API; `useOpenAI: false` always disables it. Either `USE_OPENAI=false` or `USE_OPENAI_FALLBACK=false` disables both paths. Environment credentials alone cannot enable OpenAI.

### Local SQLite

Without a Plex URL, standalone installations can read a local Plex database using the optional `sqlite3` package. Use `npm ci` with optional dependencies and install scripts enabled. The scanner checks configured paths, `PLEX_DB_PATH`, then platform locations. The database must be a `.db` file under a permitted Plex directory. The initial scan creates a temporary copy beside it, so the directory must be writable. Episode enumeration opens the source read-only. Prefer the HTTP API if the database is remote or the native binding is unavailable.

### Environment

See [.env.example](../.env.example) for optional overrides. `PORT` must be an integer from 1 to 65535. The default is 3000. Keep the application on loopback unless an [authentication boundary](../SECURITY.md) protects all access.

## Docker

Build from the repository root so the image contains the checked-out source. Docker builds for the host architecture; add `--platform linux/amd64` or `--platform linux/arm64` to target the other one.

```sh
docker build -t plex-completion-scanner .
docker run --rm -p 127.0.0.1:3000:3000 -v plex-scanner-data:/data plex-completion-scanner
```

Configure the Plex HTTP API in the browser. This image omits SQLite. `/data` persists across restarts. The container listens on all interfaces internally; publish only to loopback and use a trusted container network. `/api/health` reports process readiness without contacting Plex.

## Home Assistant

Add `https://github.com/drandarov-io/plex-completion-scanner` to the app store repositories. Install Plex Completion Scanner and configure Plex, TMDb and TheTVDB through Supervisor. Open it through ingress. See [app documentation](../home-assistant/DOCS.md) for sensor setup and discovery.

For the optional integration, add the same URL to HACS as an integration repository. Restart Home Assistant after installation and add Plex Completion Scanner under Devices & Services. The app slug is `plex-completion-scanner` and the integration domain `plex_completion_scanner`. Installations from 3.0.0 or earlier used `series-complete-plex` and `series_complete`; reinstall the app and add the integration again.
