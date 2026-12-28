const { test } = require('node:test');
const assert = require('node:assert/strict');

global.document = { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] };
global.window = { addEventListener() {} };
Object.defineProperty(global, 'localStorage', { value: { getItem: () => null } });
const { RetryManager } = require('../web/js/retry-manager');

function limited() {
    throw Object.assign(new Error('Rate limited'), {
        status: 429, response: new Response(null, { headers: { 'Retry-After': '37' } })
    });
}

test('Retry-After overrides the retry delay cap', async () => {
    const manager = new RetryManager();
    let waited;
    manager.delay = async ms => { waited = ms; };
    let attempts = 0;
    const result = await manager.retryApiCall(() => ++attempts === 1 ? limited() : 'ok');
    assert.equal(result, 'ok');
    assert.equal(waited, 37000);
});

test('stopping during a rate limit wait allows a fresh attempt without replaying the cancelled one', async () => {
    const manager = new RetryManager();
    const controller = new AbortController();
    let attempts = 0;
    const pending = manager.retryApiCall(() => { attempts++; limited(); }, { signal: controller.signal });
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(attempts, 1);
    assert.equal(manager.activeRetries.size, 0);
    assert.equal(await manager.retryApiCall(() => 'resumed'), 'resumed');
});
