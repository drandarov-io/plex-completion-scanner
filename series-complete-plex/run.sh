#!/usr/bin/with-contenv bashio

cd /app
if [[ ! -f /data/options.json ]]; then
    exec node server.js
fi

# The server reads Supervisor's options directly, even when discovery is unavailable.
if [[ -z "${SUPERVISOR_TOKEN:-}" ]]; then
    bashio::log.warning "Supervisor token unavailable; automatic discovery cannot run."
    exec node server.js
fi

# Send discovery info to Home Assistant so the integration can auto-detect this app
send_discovery() {
    local retries=0
    local max_retries=10
    # Wait for the web server to be ready
    while [ $retries -lt $max_retries ]; do
        if curl -fsS -o /dev/null http://127.0.0.1:3000/api/health 2>/dev/null; then
            bashio::log.info "Web server is ready, sending discovery to Home Assistant..."
            curl -fsS -o /dev/null -X POST \
                -H "Authorization: Bearer ${SUPERVISOR_TOKEN}" \
                -H "Content-Type: application/json" \
                -d "{\"service\":\"series_complete\",\"config\":{\"host\":\"$(hostname)\",\"port\":3000}}" \
                http://supervisor/discovery 2>/dev/null && \
                bashio::log.info "Discovery sent successfully" || \
                bashio::log.warning "Discovery send failed (integration may not be installed yet)"
            return
        fi
        retries=$((retries + 1))
        sleep 2
    done
    bashio::log.warning "Web server did not start within ${max_retries} attempts, skipping discovery"
}

# Send discovery in background so it doesn't block startup
send_discovery &

bashio::log.info "Starting Plex Completion Scanner..."
exec node server.js
