const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const compareEpisodes = require('../src/domain/services/episode-comparison');
const { inventoryKey } = require('../src/domain/services/series-identity');
const PlexApiService = require('../src/infrastructure/services/PlexApiService');
const CacheRepository = require('../src/infrastructure/repositories/CacheRepository');
const Series = require('../src/domain/entities/Series');
const SeriesConsolidationService = require('../src/domain/services/SeriesConsolidationService');

test('consolidation merges copies but keeps remakes and unknown years separate', () => {
    const releases = [1997, 2016, 2016, null, null].map((year, index) =>
        new Series({ id: String(index + 1), title: 'Example', year, folders: [`copy-${index}`] }));
    const result = new SeriesConsolidationService().consolidate(releases);
    assert.deepEqual(result.map(s => s.year), [1997, 2016, null, null]);
    assert.deepEqual(result[1].folders, ['copy-1', 'copy-2']);
});

test('different releases and changes to grouped Plex copies invalidate comparisons', () => {
    const show = { title: 'Example', year: 2016, id: 2 };
    assert.notEqual(inventoryKey(show), inventoryKey({ ...show, year: 1997 }));
    assert.notEqual(inventoryKey(show), inventoryKey({ ...show, plexIds: [2, 3] }));
    assert.equal(inventoryKey(show), inventoryKey({ ...show, title: ' example ' }));
});

test('offset numbering reports both unmatched lists without counting copies twice', () => {
    const episodes = Array.from({ length: 12 }, (_, i) => ({ number: i + 1, aired: '2017-01-01' }));
    const seasons = [1, 2].map(number => ({ number, episodes }));
    const library = episodes.flatMap(({ number }) => [
        { season: 1, number }, { season: 2, number: number + 12 }
    ]);
    const result = compareEpisodes(seasons, [...library, ...library, { season: 3, number: 1 }]);
    assert.equal(result.totalEpisodes, 24);
    assert.equal(result.matchedEpisodes, 12);
    assert.deepEqual(result.rows[1].missing, episodes);
    assert.deepEqual(result.unmatchedPlex, [...library.filter(ep => ep.season === 2), { season: 3, number: 1 }]);
});

test('specials, future and undated episodes do not trigger numbering conflicts', () => {
    const seasons = [
        { number: 0, episodes: [{ number: 1, aired: '2020-01-01' }] },
        { number: 1, episodes: [
            { number: 1, aired: '2020-01-01' }, { number: 2, aired: '2020-01-02' }, { number: 3, aired: null }
        ] }
    ];
    const library = [{ season: 0, number: 3 }, ...[1, 2, 3].map(number => ({ season: 1, number }))];
    const result = compareEpisodes(seasons, library, '2020-01-01');
    assert.equal(result.totalEpisodes, 1);
    assert.equal(result.matchedEpisodes, 1);
    assert.equal(result.missingSpecials, 1);
    assert.equal(result.rows[1].excluded, 2);
    assert.deepEqual(result.unmatchedPlex, []);
    assert.throws(() => compareEpisodes(seasons, [{ number: 1 }]), /Incomplete Plex/);
});

test('Plex inventory is read afresh and truncated responses fail', async () => {
    const plex = new PlexApiService();
    const container = { totalSize: 1, Metadata: [{ parentIndex: 1, index: 1 }] };
    plex._client = { get: async () => ({ data: { MediaContainer: container } }) };
    assert.equal((await plex.getEpisodeNumbers(1)).length, 1);
    container.totalSize++;
    await assert.rejects(plex.getEpisodeNumbers(1), /Incomplete Plex/);
    container.Metadata.push({ parentIndex: 0, index: 2 });
    assert.deepEqual((await plex.getEpisodeNumbers(1))[1], { season: 0, number: 2 });
});

test('flushing overlapping cache checkpoints keeps the latest snapshot, including clears', async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'scanner-cache-'));
    t.after(() => fs.rm(dir, { recursive: true }));
    const file = path.join(dir, 'cache.json');
    const cache = new CacheRepository(file);
    await cache.initialize();
    cache.cache.set(1, { seriesId: 1, metadata: { totalEpisodes: 1 } });
    await cache.persist();
    const first = cache.flush();
    cache.cache.set(2, { seriesId: 2, metadata: { totalEpisodes: 2 } });
    await cache.persist();
    await Promise.all([first, cache.flush()]);
    assert.equal(JSON.parse(await fs.readFile(file)).length, 2);
    await cache.clear();
    await cache.flush();
    assert.deepEqual(JSON.parse(await fs.readFile(file)), []);
});
