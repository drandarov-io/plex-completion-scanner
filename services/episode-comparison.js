// Compare provider numbering with Plex, not the library's aggregate leaf count.
function compareEpisodes(seasons, library, today = new Date().toISOString().slice(0, 10)) {
    const owned = new Set();
    const unmatched = new Map();
    for (const { season, number } of library) {
        if (!Number.isInteger(season) || !Number.isInteger(number)) {
            throw new Error('Incomplete Plex episode numbering. Previous analysis retained.');
        }
        const key = `${season}:${number}`;
        owned.add(key);
        if (season > 0) unmatched.set(key, { season, number });
    }

    // A known but unaired episode is neither missing nor a numbering conflict.
    const rows = seasons.map(({ number, episodes }) => {
        for (const ep of episodes) unmatched.delete(`${number}:${ep.number}`);
        const aired = episodes.filter(ep => ep.aired && ep.aired <= today);
        const missing = aired.filter(ep => !owned.has(`${number}:${ep.number}`));
        return { number, total: aired.length, missing, excluded: episodes.length - aired.length };
    });

    // Specials have their own coverage and never contribute to regular completion.
    const regular = rows.filter(row => row.number > 0 && row.total);
    const specials = rows.find(row => row.number === 0);
    const totalEpisodes = regular.reduce((sum, row) => sum + row.total, 0);
    const matched = regular.reduce((sum, row) => sum + row.total - row.missing.length, 0);
    return {
        rows,
        unmatchedPlex: [...unmatched.values()].sort((a, b) => a.season - b.season || a.number - b.number),
        totalEpisodes,
        totalSeasons: regular.length,
        matchedEpisodes: matched,
        matchedSeasons: regular.filter(row => row.total > row.missing.length).length,
        missingSpecials: specials?.missing.length || 0
    };
}

module.exports = compareEpisodes;
