const { test } = require('node:test');
const assert = require('node:assert/strict');
const MonitoringService = require('../src/infrastructure/services/MonitoringService');

test('overlapping runs of a metric are timed independently', t => {
    let now = 1000;
    t.mock.method(Date, 'now', () => now);
    const monitoring = new MonitoringService();

    const first = monitoring.startTimer('analysis');
    now += 100;
    const second = monitoring.startTimer('analysis');
    now += 100;
    first.end();
    now += 50;
    second.end();

    const { count, completed, avgDuration, lastDuration } = monitoring.generateReport().metrics.analysis;
    assert.deepEqual({ count, completed, avgDuration, lastDuration }, { count: 2, completed: 2, avgDuration: 175, lastDuration: 150 });
});

test('failed runs keep their message and stay out of the average', () => {
    const monitoring = new MonitoringService();

    const run = monitoring.startTimer('analysis');
    run.fail(new Error('lookup failed'));
    run.end();

    const metric = monitoring.generateReport().metrics.analysis;
    assert.equal(metric.errors, 1);
    assert.equal(metric.completed, 0);
    assert.equal(metric.avgDuration, 0);

    const [error] = monitoring.getDashboardData().recentErrors;
    assert.equal(error.message, 'lookup failed');
    assert.equal('stack' in error, false);
});

test('requests are counted beyond the retained log and drive the health error rate', () => {
    const monitoring = new MonitoringService();
    monitoring.maxRequestLog = 2;

    monitoring.trackRequest('GET', '/api/a', 200, 5);
    monitoring.trackRequest('GET', '/api/b', 500, 5);
    monitoring.trackRequest('GET', '/api/c', 200, 5);

    const dashboard = monitoring.getDashboardData();
    assert.deepEqual(dashboard.requests, { total: 3, failed: 1 });
    assert.equal(dashboard.recentRequests.length, 2);
    assert.equal(dashboard.health.indicators.errorRate, '50.00%');
});

test('reset clears the collected data and keeps a fresh sample', async () => {
    const monitoring = new MonitoringService();
    monitoring.startTimer('analysis').end();
    monitoring.trackRequest('GET', '/api/a', 500, 5);

    await monitoring.reset();

    const dashboard = monitoring.getDashboardData();
    assert.deepEqual(dashboard.metrics, {});
    assert.deepEqual(dashboard.requests, { total: 0, failed: 0 });
    assert.equal(dashboard.history.length, 1);
});

test('memory history is bounded and reports peak usage', () => {
    const monitoring = new MonitoringService();
    for (let i = 0; i < 300; i++) monitoring._sample();

    const { history, system } = monitoring.getDashboardData();
    assert.equal(history.length, 240);
    assert.ok(system.peakRss >= system.rss);
});
