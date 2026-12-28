const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { promisify } = require('node:util');
const sqlite = require('sqlite3');
const service = require('../src/infrastructure/services/SecureDatabaseService');
const compareEpisodes = require('../src/domain/services/episode-comparison');

test('SQLite scans a disposable library and enumerates episodes read-only', async t => {
    const dir = path.resolve('test-databases');
    const created = await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${randomUUID()}.db`);
    t.after(async () => {
        await service.closeConnection(file);
        await fs.unlink(file);
        if (created) await fs.rmdir(dir);
    });

    const fixture = new sqlite.Database(file);
    try {
        await promisify(fixture.exec.bind(fixture))(`
            CREATE TABLE library_sections (id INTEGER, name TEXT);
            INSERT INTO library_sections VALUES (1, 'TV Shows');
            CREATE TABLE media_items (id INTEGER, metadata_item_id INTEGER);
            CREATE TABLE media_parts (media_item_id INTEGER, file TEXT);
            CREATE TABLE metadata_items (id INTEGER PRIMARY KEY, parent_id INTEGER, metadata_type INTEGER,
                "index" INTEGER, title TEXT, library_section_id INTEGER, year, studio, content_rating,
                summary, originally_available_at, tags_genre);
            INSERT INTO metadata_items (id, parent_id, metadata_type, "index", title, library_section_id) VALUES
                (1, NULL, 2, NULL, 'Example', 1),
                (2, 1, 3, 0, 'Specials', 1), (3, 1, 3, 1, 'Season 1', 1),
                (4, 2, 4, 1, 'Special', 1), (5, 3, 4, 2, 'Episode 2', 1);
        `);
    } finally {
        await promisify(fixture.close.bind(fixture))();
    }

    const original = await fs.readFile(file);
    const { series } = await service.loadPlexSeries(file);
    assert.equal(series[0].episode_count, 2);
    assert.equal(service.connections.size, 0);
    const library = await service.getEpisodeNumbers(file, series[0].id);
    const episodes = [1, 2].map(number => ({ number, aired: '2020-01-01' }));
    const result = compareEpisodes([0, 1].map(number => ({ number, episodes })), library);
    assert.deepEqual(result.rows[1].missing, [episodes[0]]);
    assert.deepEqual(result.rows[0].missing, [episodes[1]]);
    await assert.rejects(service.executeQuery(file, 'DELETE FROM metadata_items'), /SQLITE_READONLY/);
    await service.closeConnection(file);
    assert.equal(service.connections.size, 0);
    assert.deepEqual(await fs.readFile(file), original);
});
