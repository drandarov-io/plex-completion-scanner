// Without a release year, a shared title alone cannot identify a remake.
function releaseKey({ title, year, id }) {
    return JSON.stringify([title.trim().toLowerCase(), year || `plex:${id}`]);
}

function inventoryKey(series) {
    return JSON.stringify([releaseKey(series), series.plexIds ?? [series.id]]);
}

module.exports = { releaseKey, inventoryKey };
