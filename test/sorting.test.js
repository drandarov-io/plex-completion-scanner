const { test } = require('node:test');
const assert = require('node:assert/strict');

const series = [
    { id: 1, title: 'Zebra', completionPercentage: 100 },
    { id: 2, title: 'Alpha', completionPercentage: 50 },
    { id: 3, title: 'Bravo', completionPercentage: 100 }
];
const grid = { style: {} };
const sort = { value: 'name-asc' };
const elements = {
    'sort-select': sort,
    'series-grid': grid,
    'specials-note': { classList: { toggle() {} } },
    'pagination-controls': { style: {}, querySelectorAll: () => [] },
    'stat-series': {}, 'stat-complete': {}, 'stat-incomplete': {}
};

const window = { scrollTo() {} };
global.window = window;
global.document = {
    addEventListener() {},
    getElementById: id => elements[id],
    querySelectorAll: () => []
};
Object.defineProperty(global, 'localStorage', {
    value: { getItem: () => JSON.stringify({ series, version: 2, timestamp: Date.now() }) }
});
require('../web/js/app');

test('cache reload sorts the whole library before pagination and retains the selected order through filters', () => {
    window.state.pageSize = 2;
    window.loadFromCache();
    const titles = () => [...grid.innerHTML.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map(match => match[1]);
    assert.deepEqual(titles(), ['Alpha', 'Bravo']);
    window.changePage(2);
    assert.deepEqual(titles(), ['Zebra']);

    window.setFilter('complete');
    assert.deepEqual(titles(), ['Bravo', 'Zebra']);
    sort.value = 'name-desc';
    window.loadFromCache();
    assert.deepEqual(titles(), ['Zebra', 'Bravo']);
    assert.equal(window.state.filteredSeries.length, 2);
    assert.deepEqual(window.state.series, series);
});
