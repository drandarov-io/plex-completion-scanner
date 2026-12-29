// Classifies why the library cannot be loaded, so the UI can offer the right next step.
const HTTP_STATUS = {
    not_configured: 409,
    invalid_credentials: 401,
    unreachable: 502,
    internal_error: 500
};

const TIMEOUT_CODES = new Set(['ETIMEDOUT', 'ECONNABORTED']);
const NETWORK_CODES = new Set([
    'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH', 'ERR_NETWORK'
]);
const TLS_CODE = /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ERR_TLS|ERR_SSL/;

const where = managed => managed ? 'the add-on configuration' : 'Settings';

function problem(code, message) {
    return { code, status: HTTP_STATUS[code], message };
}

function setupProblem(managed) {
    return problem('not_configured', managed
        ? 'Set the Plex URL and token in the add-on configuration, then restart the add-on.'
        : 'Add your Plex server URL and token in Settings to load your library.');
}

// Reports whether a library source is configured, without contacting Plex.
function libraryStatus({ plex, managed = false, sqliteAvailable = false }) {
    const url = plex?.url?.trim();
    const mode = url || !sqliteAvailable ? 'api' : 'sqlite';
    if (mode === 'api' && !(url && plex.token?.trim())) {
        const { code, message } = setupProblem(managed);
        return { ready: false, mode, managed, code, error: message };
    }
    return { ready: true, mode, managed };
}

function classifyLibraryError(error, { managed = false } = {}) {
    const status = error?.response?.status;
    const code = String(error?.code ?? '');
    if (code === 'PLEX_NOT_CONFIGURED') return setupProblem(managed);
    if (status === 401 || status === 403) {
        return problem('invalid_credentials', `Plex rejected the token. Check it in ${where(managed)}.`);
    }
    if (status >= 500) {
        return problem('unreachable', `The Plex server reported an error (HTTP ${status}). Try again in a moment.`);
    }
    if (status) {
        return problem('unreachable',
            `The address answered, but not like a Plex server (HTTP ${status}). Check the URL and port in ${where(managed)}.`);
    }
    if (TIMEOUT_CODES.has(code)) {
        return problem('unreachable', 'The Plex server did not respond in time. Check that it is running and reachable from here.');
    }
    if (TLS_CODE.test(code)) {
        return problem('unreachable', `The Plex server's certificate could not be verified. Use its http:// address in ${where(managed)} or install a trusted certificate.`);
    }
    if (NETWORK_CODES.has(code)) {
        return problem('unreachable', `Could not connect to the Plex server. Check the URL in ${where(managed)} and that the server is running.`);
    }
    return problem('internal_error', 'The library could not be loaded because of an internal error. Check the server log for details.');
}

module.exports = { HTTP_STATUS, libraryStatus, classifyLibraryError };
