# Security

Report sensitive issues through [private vulnerability reporting](https://github.com/drandarov-io/plex-completion-scanner/security/advisories/new). Include the revision and reproduction steps using synthetic data. Do not post tokens, PINs, configuration, library caches or unredacted logs.

## Access

The scanner has no application login. Anyone who can reach it can read library information and perform operations such as replacing credentials or clearing caches. CORS, rate limits and the report-only content security policy do not authenticate callers.

Keep standalone instances on loopback. For shared access, authenticate both HTTP and WebSocket connections at a trusted proxy, use TLS and prevent direct access to the backend. Restrict setup and Plex connection testing to trusted operators. In Home Assistant use ingress and keep the app network private.

## Data

The scanner reads Plex without writing to its library. Scanner configuration contains plaintext credentials. New configuration files request owner-only permissions on POSIX systems. Restrict directory access with the operating system's permissions, including Windows ACLs. Protect browser storage, exports and logs as library data.

Provider lookups send show information to external services. OpenAI fallback and verification require explicit opt-in. See [configuration](docs/INSTALL.md#metadata) for disable switches.
