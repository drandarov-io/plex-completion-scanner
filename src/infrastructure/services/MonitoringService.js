/**
 * Monitoring Service
 * Tracks application performance metrics and health
 *
 * Part of Infrastructure Layer - Clean Architecture
 */

const v8 = require('v8');

const SAMPLE_INTERVAL_MS = 15000;
const MAX_SAMPLES = 240; // one hour of history

class MonitoringService {
  constructor() {
    this.startTime = Date.now();
    this.maxErrorLog = 100;
    this.maxRequestLog = 1000;
    this.sampler = null;
    this._clear();

    // The first CPU sample is measured against the process start
    this.cpuBaseline = {
      usage: { user: 0, system: 0 },
      at: process.hrtime.bigint() - BigInt(Math.round(process.uptime() * 1e9))
    };
  }

  _clear() {
    this.metrics = new Map();
    this.errors = [];
    this.requests = [];
    this.totalRequests = 0;
    this.failedRequests = 0;
    this.history = [];
    this.peakRss = 0;
  }

  /**
   * Initialize the monitoring service and start sampling memory and CPU
   */
  init() {
    this.startTime = Date.now();
    clearInterval(this.sampler);
    this._sample();
    this.sampler = setInterval(() => this._sample(), SAMPLE_INTERVAL_MS);
    this.sampler.unref();
    console.log('[Monitoring] Service initialized');
  }

  /**
   * Start timing one run of a metric. Every run has its own clock, so
   * concurrent runs of the same metric do not disturb each other.
   * @param {string} metric - Metric name (e.g., 'database_read', 'analysis')
   * @returns {{end: Function, fail: Function}} Call exactly one of them when the run finishes
   */
  startTimer(metric) {
    if (!this.metrics.has(metric)) {
      this.metrics.set(metric, { count: 0, completed: 0, errors: 0, totalDuration: 0, lastDuration: 0, lastRun: null });
    }
    const data = this.metrics.get(metric);
    const startedAt = Date.now();
    let finished = false;

    data.count++;
    data.lastRun = new Date().toISOString();

    return {
      end: () => {
        if (finished) return;
        finished = true;
        data.completed++;
        data.lastDuration = Date.now() - startedAt;
        data.totalDuration += data.lastDuration;
      },
      fail: error => {
        if (finished) return;
        finished = true;
        data.errors++;
        this._logError(metric, error);
      }
    };
  }

  /**
   * Log an error
   * @private
   */
  _logError(context, error) {
    this.errors.push({
      timestamp: new Date().toISOString(),
      context,
      message: String(error?.message ?? error ?? 'Unknown error')
    });

    // Keep error log bounded
    if (this.errors.length > this.maxErrorLog) {
      this.errors.shift();
    }
  }

  /**
   * Track a request
   * @param {string} method - HTTP method
   * @param {string} path - Request path
   * @param {number} statusCode - Response status code
   * @param {number} duration - Request duration in ms
   */
  trackRequest(method, path, statusCode, duration) {
    this.totalRequests++;
    if (statusCode >= 500) this.failedRequests++;

    this.requests.push({
      timestamp: new Date().toISOString(),
      method,
      path,
      statusCode,
      duration
    });

    // Keep request log bounded
    if (this.requests.length > this.maxRequestLog) {
      this.requests.shift();
    }
  }

  /**
   * Record memory and CPU usage
   * @private
   */
  _sample() {
    const now = process.hrtime.bigint();
    const usage = process.cpuUsage();
    const elapsedUs = Number(now - this.cpuBaseline.at) / 1000;
    const previous = this.history.at(-1);
    let cpu = previous?.cpu ?? 0;

    // Shorter intervals are too noisy to give a meaningful percentage
    if (elapsedUs >= 1e6) {
      const busyUs = usage.user - this.cpuBaseline.usage.user + usage.system - this.cpuBaseline.usage.system;
      cpu = Math.round(busyUs / elapsedUs * 1000) / 10;
      this.cpuBaseline = { usage, at: now };
    }

    const { rss, heapUsed } = process.memoryUsage();
    this.peakRss = Math.max(this.peakRss, rss);
    this.history.push({ timestamp: Date.now(), rss, heapUsed, cpu });
    if (this.history.length > MAX_SAMPLES) {
      this.history.shift();
    }
  }

  /**
   * Generate performance report
   * @returns {Object} Performance report
   */
  generateReport() {
    const metricsReport = {};
    this.metrics.forEach((data, name) => {
      metricsReport[name] = {
        count: data.count,
        completed: data.completed,
        errors: data.errors,
        avgDuration: data.completed ? Math.round(data.totalDuration / data.completed) : 0,
        lastDuration: data.lastDuration,
        lastRun: data.lastRun
      };
    });

    return {
      uptime: this._formatUptime(Date.now() - this.startTime),
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
      metrics: metricsReport,
      errorCount: this.errors.length,
      requestCount: this.totalRequests
    };
  }

  /**
   * Get dashboard data
   * @returns {Object} Dashboard data
   */
  getDashboardData() {
    const memUsage = process.memoryUsage();
    const cpuSamples = this.history.map(sample => sample.cpu);

    return {
      uptime: this._formatUptime(Date.now() - this.startTime),
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
      memory: {
        heapUsed: this._formatBytes(memUsage.heapUsed),
        heapTotal: this._formatBytes(memUsage.heapTotal),
        external: this._formatBytes(memUsage.external),
        rss: this._formatBytes(memUsage.rss),
        raw: memUsage
      },
      system: {
        rss: memUsage.rss,
        peakRss: Math.max(this.peakRss, memUsage.rss),
        averageCpu: cpuSamples.length
          ? Math.round(cpuSamples.reduce((sum, cpu) => sum + cpu, 0) / cpuSamples.length * 10) / 10
          : 0
      },
      history: this.history,
      metrics: this.generateReport().metrics,
      requests: { total: this.totalRequests, failed: this.failedRequests },
      recentErrors: this.errors.slice(-10),
      recentRequests: this.requests.slice(-50),
      health: this._calculateHealth()
    };
  }

  /**
   * Calculate health score
   * @private
   */
  _calculateHealth() {
    const errorRate = this.requests.length > 0
      ? this.requests.filter(r => r.statusCode >= 500).length / this.requests.length
      : 0;

    // V8 grows the heap on demand, so usage is judged against the heap limit rather than the current heap size
    const memoryPressure = process.memoryUsage().heapUsed / v8.getHeapStatistics().heap_size_limit;

    let score = 100;
    score -= errorRate * 50;
    score -= memoryPressure > 0.9 ? 30 : memoryPressure > 0.7 ? 15 : 0;

    return {
      score: Math.max(0, Math.round(score)),
      status: score >= 80 ? 'healthy' : score >= 50 ? 'degraded' : 'unhealthy',
      indicators: {
        errorRate: `${(errorRate * 100).toFixed(2)}%`,
        memoryPressure: `${(memoryPressure * 100).toFixed(1)}%`
      }
    };
  }

  /**
   * Format bytes to human readable
   * @private
   */
  _formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Format uptime to human readable
   * @private
   */
  _formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  /**
   * Reset all metrics
   */
  async reset() {
    this._clear();
    this._sample();
    console.log('[Monitoring] Metrics reset');
  }

  /**
   * Shutdown the service
   */
  async shutdown() {
    clearInterval(this.sampler);
    this.sampler = null;
    console.log('[Monitoring] Service shutdown');
  }
}

module.exports = MonitoringService;
