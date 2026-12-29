import Chart from 'chart.js/auto';
import { accentInk } from './accent.js';
import './base-path.js';

const MB = 1024 * 1024;
const grid = { color: 'rgba(255, 255, 255, 0.1)' };
let memoryChart = null;
let apiChart = null;

document.getElementById('refresh').onclick = refreshData;
document.getElementById('reset').onclick = resetMetrics;

const setText = (id, value) => { document.getElementById(id).textContent = value; };

// Elements are built with textContent so values from the server are never parsed as HTML
function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function listRow(className, ...cells) {
    const row = element('div', `flex justify-between items-center gap-4 ${className}`);
    row.append(...cells);
    return row;
}

function showError(message) {
    const banner = document.getElementById('pageError');
    banner.textContent = message ?? '';
    banner.classList.toggle('hidden', !message);
}

// Charts are updated in place, which keeps them from flashing on every refresh
function renderChart(chart, canvasId, config) {
    if (!chart) return new Chart(document.getElementById(canvasId), config);
    chart.data = config.data;
    chart.update('none');
    return chart;
}

function updateOverview({ uptime, metrics, cache, health }) {
    setText('uptime', uptime);
    setText('totalAnalyzed', metrics.analysis?.count ?? 0);
    setText('cacheHitRate', cache.hitRate === null ? '-' : `${cache.hitRate}%`);
    setText('errorRate', health.indicators.errorRate);
}

function updateMemoryChart({ history }) {
    memoryChart = renderChart(memoryChart, 'memoryChart', {
        type: 'line',
        data: {
            labels: history.map(sample => new Date(sample.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })),
            datasets: [{
                label: 'Memory (MB)',
                data: history.map(sample => Math.round(sample.rss / MB)),
                borderColor: accentInk,
                backgroundColor: `${accentInk}1a`,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, grid }, x: { grid } }
        }
    });
}

function updateAPIChart({ apis }) {
    const names = Object.keys(apis);

    apiChart = renderChart(apiChart, 'apiChart', {
        type: 'bar',
        data: {
            labels: names.map(name => name.toUpperCase()),
            datasets: [{
                label: 'API Calls',
                data: names.map(name => apis[name].calls),
                backgroundColor: accentInk,
                yAxisID: 'y'
            }, {
                label: 'Avg Time (ms)',
                data: names.map(name => apis[name].avgTime),
                backgroundColor: '#86868d',
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { type: 'linear', display: true, position: 'left', beginAtZero: true, grid },
                y1: { type: 'linear', display: true, position: 'right', beginAtZero: true, grid: { drawOnChartArea: false } }
            }
        }
    });
}

function updateAPIStats({ apis }) {
    const rows = Object.entries(apis).map(([name, stats]) => {
        const details = element('div', 'text-sm text-gray-400');
        details.append(
            element('span', '', `${stats.calls} calls`),
            element('span', 'mx-2', '•'),
            element('span', '', `${stats.avgTime}ms avg`),
            element('span', 'mx-2', '•'),
            element('span', stats.errorRate === 0 ? 'text-green-500' : 'text-red-500', `${stats.errorRate}% errors`)
        );
        return listRow('p-3 bg-gray-700 rounded-sm', element('span', 'font-medium', name.toUpperCase()), details);
    });

    document.getElementById('apiStats').replaceChildren(
        ...(rows.length ? rows : [element('p', 'text-gray-400', 'No external API calls yet.')])
    );
}

function updateErrorStats({ errors, requests }) {
    const sections = [
        listRow('', element('span', '', 'Logged errors:'), element('span', 'font-bold text-red-500', errors.total)),
        listRow('', element('span', '', 'Failed requests (5xx):'), element('span', 'font-bold text-red-500', requests.failed))
    ];

    const types = Object.entries(errors.byType).sort((a, b) => b[1] - a[1]);
    if (types.length) {
        sections.push(element('h3', 'font-medium pt-2', 'Error Types'));
        sections.push(...types.map(([type, count]) => listRow('p-2 bg-gray-700 rounded-sm',
            element('span', 'text-sm', type), element('span', 'text-sm font-medium', count))));
    }

    if (errors.recent.length) {
        sections.push(element('h3', 'font-medium pt-2', 'Recent Errors'));
        sections.push(...errors.recent.slice(-5).reverse().map(({ type, message, timestamp }) => {
            const entry = element('div', 'p-2 bg-gray-700 rounded-sm text-sm');
            entry.append(
                element('span', 'text-gray-400', `${new Date(timestamp).toLocaleTimeString()} ${type}: `),
                element('span', 'break-words', message)
            );
            return entry;
        }));
    }

    document.getElementById('errorStats').replaceChildren(...sections);
}

function updateSystemInfo({ system, health }) {
    setText('health', `${health.status} (${health.score})`);
    setText('peakMemory', `${Math.round(system.peakRss / MB)} MB`);
    setText('currentMemory', `${Math.round(system.rss / MB)} MB`);
    setText('avgCpuLoad', `${system.averageCpu.toFixed(1)}%`);
}

async function refreshData() {
    try {
        const response = await fetch('/api/monitoring/dashboard');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        updateOverview(data);
        updateMemoryChart(data);
        updateAPIChart(data);
        updateAPIStats(data);
        updateErrorStats(data);
        updateSystemInfo(data);
        showError(null);
    } catch (error) {
        console.error('Failed to load monitoring data:', error);
        showError('Monitoring data could not be loaded. Showing the last known values.');
    }
}

async function resetMetrics() {
    if (!confirm('Reset all monitoring metrics?')) return;

    try {
        const response = await fetch('/api/monitoring/reset', { method: 'POST' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await refreshData();
    } catch (error) {
        console.error('Failed to reset metrics:', error);
        showError('Metrics could not be reset.');
    }
}

// Initial load and auto-refresh
refreshData();
setInterval(refreshData, 10000); // Refresh every 10 seconds
