# Changelog

## 3.2.0

- Show **Connect your Plex server** with a link to Settings on a first start, instead of failing requests for a library that cannot be read. Saving valid Plex settings loads the library without a page reload.
- Tell apart a missing configuration, rejected credentials, an unreachable server and internal errors. Each one gets a message that says what to do next. The library endpoints answer with `409`, `401`, `502` or `500` and a `code`.
- Add `GET /api/library/status`, which reports whether a library source is configured without contacting Plex.
- Fix the monitoring dashboard: it counts requests, errors and OpenAI calls cumulatively, times operations, measures memory against the real heap limit and updates in place.

## 3.1.0

- Build the image on the official Node.js 26 Alpine base and run the tests on Node.js 26.
- Publish the image tags `3`, `3.0` and `latest` besides the exact version, so Docker and TrueNAS can follow a major version. Builds of the main branch are published as `edge`.
- Document the published images, their tags and the TrueNAS Scale setup.
- Keep npm packages, GitHub Actions and the base image up to date through one monthly pull request, and publish dependency-only releases automatically.

## 3.0.1

- Rename the Home Assistant app slug to `plex-completion-scanner` and the integration domain to `plex_completion_scanner`. Reinstall the app and add the integration again.
- Build one image from the official Node.js 24 Alpine base for Docker, TrueNAS and Home Assistant. The scanner announces itself to Supervisor directly. The armv7 image is no longer built.
- Update Express, Tailwind CSS, helmet, dotenv and OpenAI to their latest major versions. The interface looks the same.

## 3.0.0

- Compare aired episodes by season and episode number. Report missing specials separately and flag uncertain numbering for review.
- Keep shows with different release years separate. Distinguish unavailable comparisons from complete series.
- Stop and resume library analysis. Keep the selected sort order when filtering or reloading cached results.
- Keep stored credentials out of the browser and require explicit consent for OpenAI requests.
- Update the scanner interface, add a browser-local accent color and include an illustrated user guide.
- Build the Home Assistant app from the checked-out source. Existing app and integration identifiers stay unchanged.

## 2.6.10

Maintenance, security audit and bug-fix release.

Security:
- Update all runtime dependencies to patched versions (axios, express, ws, validator, express-validator, express-rate-limit, helmet, cors, openai) — runtime dependency audit is now clean
- `GET /api/settings?full=true` now returns full API keys only to local (loopback) callers; remote/HA/LAN callers always receive masked keys
- Harden `POST /api/plex/test` against SSRF: validate the URL scheme, send the Plex token as a header instead of in the URL, block the cloud-metadata link-local range, disable redirect following, and cap the response size
- Stop logging full Axios errors in the API monitor (they contained the API key in `config.params`/headers)
- Tighten the database-path allow-list (removed a substring check that let any path containing the Plex DB filename bypass the directory restriction)
- Harden the CI secret-scanning workflow

Bug fixes:
- HACS coordinator now marks the update as failed (sensors become "unavailable") on a non-200 response instead of silently reporting zeros
- Close the SQLite connection on every database load (fixes a file-descriptor/memory leak)
- Fix a hang when an empty query list was passed to the transaction helper
- Add the missing `SeriesMetadata.getYear()` that broke the v2 cache-load path
- Remove non-functional Helmet options (`expectCt`, `permissionsPolicy`) that Helmet silently ignored, plus a dead CSP nonce placeholder; remove a duplicate stub route that shadowed the real database loader
- Fix Advanced Search (was reading the wrong response shape and field names, which wiped the library view)
- Fix all exports (CSV/JSON/HTML/Markdown) that used wrong field names and reported 0/0 episodes
- Harden HTML escaping against non-string values

## 2.6.9

- Fix addon restart loop: add missing `wget` to Docker image (required by healthcheck)
- Remove `config.default.json` from Docker image to avoid Supervisor config warning

## 2.6.8

- Fix Docker build for aarch64: use multi-stage build to avoid QEMU npm crash (Illegal instruction)
- npm dependencies now install natively on x86, node_modules copied to target arch

## 2.6.7

- Fix HACS integration sensors showing 0: coordinator was using GET instead of POST for `/api/get-series`

## 2.6.6

- Fix HA Supervisor addon detection: rename `config.json` to `config.default.json` to prevent conflict with addon config schema
- App auto-creates `config.json` from built-in defaults on first run

## 2.6.5

- Show hostname and port in Settings for HACS integration setup (copy to clipboard)
- Expose hostname/port via `/api/config/mode` endpoint

## 2.6.4

- Fix analysis cache persistence: analysis results no longer lost after HA restart or browser cache expiry
- Server-side analysis cache is now merged into all series API responses
- Fix HA hostname detection: use correct hash-based hostname (`e81ba94f-series-complete-plex`) for third-party apps
- Update integration config flow with correct fallback hostnames
- Reduce cache save debounce from 5s to 2s for faster persistence

## 2.6.3

- Fix HTML entity encoding in Plex API series titles (e.g. `&#x27;` in "Jupiter's Legacy", `&amp;` in "Locke & Key")
- Fix series detail/info button not working in API mode (ratingKey type mismatch)
- Fix sort dropdown showing white text on white background in HA ingress
- Fix header buttons overlapping stats on narrower screens
- Use app logo in header instead of generic icon
- Fix reverse proxy trust for HA ingress (express-rate-limit)
- Remove commercial use notice from documentation

## 2.6.2

- Fix HA app startup: bypass S6 overlay, run Node.js directly
- Add trademark disclaimers and security policy

## 2.6.1

- Fix HA app startup (S6 overlay permissions)
- Fix AppArmor profile for S6 overlay v3 compatibility
- Add trademark disclaimers and security policy

## 2.6.0

- Initial Home Assistant app release
- Plex REST API support (connect to any Plex server over the network)
- Dual mode architecture: SQLite (local) or API (network)
- Home Assistant ingress support for seamless sidebar integration
- Automatic configuration via HA app options
- Multi-architecture support (amd64, aarch64, armv7)

## 2.5.1

- UI improvements with Lucide SVG icons
- Glass morphism design refinements
- Bug fixes for modal close behavior
- Rate limiting and input validation improvements
