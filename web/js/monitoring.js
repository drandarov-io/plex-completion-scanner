import Chart from 'chart.js/auto';
import { accentInk } from './accent.js';
import './base-path.js';
document.getElementById('refresh').onclick = refreshData;
document.getElementById('reset').onclick = resetMetrics;
let memoryChart = null;
let apiChart = null;

async function fetchMonitoringData() {
    try {
        const [reportResponse, dashboardResponse, errorResponse] = await Promise.all([
            fetch('/api/monitoring/report'),
            fetch('/api/monitoring/dashboard'),
            fetch('/api/error-stats')
        ]);

        const report = await reportResponse.json();
        const dashboard = await dashboardResponse.json();
        const errors = await errorResponse.json();

        return { report: report.report, dashboard: dashboard.data, errors: errors.stats };
    } catch (error) {
        console.error('Failed to fetch monitoring data:', error);
        return null;
    }
}

function updateOverview(data) {
    document.getElementById('uptime').textContent = data.report.uptime;
    document.getElementById('totalAnalyzed').textContent = data.report.performance.totalAnalyzed;
    document.getElementById('cacheHitRate').textContent = data.report.performance.cacheHitRate;
    document.getElementById('errorRate').textContent = data.report.errors.errorRate;
}

function updateMemoryChart(data) {
    const ctx = document.getElementById('memoryChart').getContext('2d');

    if (memoryChart) {
        memoryChart.destroy();
    }

    const metrics = data.dashboard.recentMetrics || [];
    const labels = metrics.map((_, i) => i === metrics.length - 1 ? 'Now' : `-${metrics.length - i - 1}m`);
    const memoryData = metrics.map(m => m.memory);

    memoryChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Memory (MB)',
                data: memoryData,
                borderColor: accentInk,
                backgroundColor: `${accentInk}1a`,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

function updateAPIChart(data) {
    const ctx = document.getElementById('apiChart').getContext('2d');

    if (apiChart) {
        apiChart.destroy();
    }

    const apis = Object.keys(data.report.apis);
    const calls = apis.map(api => data.report.apis[api].calls);
    const avgTimes = apis.map(api => data.report.apis[api].avgTime);

    apiChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: apis.map(api => api.toUpperCase()),
            datasets: [{
                label: 'API Calls',
                data: calls,
                backgroundColor: accentInk,
                yAxisID: 'y'
            }, {
                label: 'Avg Time (ms)',
                data: avgTimes,
                backgroundColor: '#86868d',
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
}

function updateAPIStats(data) {
    const container = document.getElementById('apiStats');
    container.innerHTML = '';

    for (const [api, stats] of Object.entries(data.report.apis)) {
        container.innerHTML += `
            <div class="flex justify-between items-center p-3 bg-gray-700 rounded-sm">
                <span class="font-medium">${api.toUpperCase()}</span>
                <div class="text-sm text-gray-400">
                    <span>${stats.calls} calls</span>
                    <span class="mx-2">•</span>
                    <span>${stats.avgTime}ms avg</span>
                    <span class="mx-2">•</span>
                    <span class="${stats.errorRate === '0%' ? 'text-green-500' : 'text-red-500'}">${stats.errorRate} errors</span>
                </div>
            </div>
        `;
    }
}

function updateErrorStats(data) {
    const container = document.getElementById('errorStats');
    container.innerHTML = '';

    container.innerHTML = `
        <div class="mb-4">
            <div class="flex justify-between items-center">
                <span>Total Errors:</span>
                <span class="font-bold text-red-500">${data.errors.totalErrors}</span>
            </div>
            <div class="flex justify-between items-center">
                <span>Critical Errors:</span>
                <span class="font-bold text-red-600">${data.report.errors.critical}</span>
            </div>
        </div>
    `;

    if (data.report.errors.topErrors.length > 0) {
        container.innerHTML += '<h3 class="font-medium mb-2">Top Error Types:</h3>';
        data.report.errors.topErrors.forEach(error => {
            container.innerHTML += `
                <div class="flex justify-between items-center p-2 bg-gray-700 rounded-sm">
                    <span class="text-sm">${error.type}</span>
                    <span class="text-sm font-medium">${error.count}</span>
                </div>
            `;
        });
    }
}

function updateSystemInfo(data) {
    document.getElementById('peakMemory').textContent = data.report.system.peakMemory;
    document.getElementById('currentMemory').textContent = data.report.system.currentMemory;
    document.getElementById('avgCpuLoad').textContent = data.report.system.avgCpuLoad.toFixed(2);
}

async function refreshData() {
    const data = await fetchMonitoringData();
    if (data) {
        updateOverview(data);
        updateMemoryChart(data);
        updateAPIChart(data);
        updateAPIStats(data);
        updateErrorStats(data);
        updateSystemInfo(data);
    }
}

async function resetMetrics() {
    if (!confirm('Wirklich alle Metriken zurücksetzen?')) return;

    try {
        await fetch('/api/monitoring/reset', { method: 'POST' });
        await refreshData();
    } catch (error) {
        console.error('Failed to reset metrics:', error);
    }
}

// Initial load and auto-refresh
refreshData();
setInterval(refreshData, 10000); // Refresh every 10 seconds
