import '@fontsource-variable/dm-sans';
import './base.css';
import './app.css';
import './js/icons.js';
import './js/base-path.js';
import './js/init-settings.js';
import './js/retry-manager.js';
import './js/retry-settings-ui.js';
import './js/export-manager.js';
import './js/statistics-manager.js';
import './js/websocket-client.js';
import './js/audio-generator.js';
import './js/advanced-search.js';
import './js/app.js';
import './js/pdf-export.js';
import './js/actions.js';

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('empty-scan').addEventListener('click', window.handleScanLibrary);

    // Sync mobile stats with desktop stats
    const syncStats = () => {
        const pairs = [
            ['stat-series', 'stat-series-mobile'],
            ['stat-complete', 'stat-complete-mobile'],
            ['stat-incomplete', 'stat-incomplete-mobile']
        ];
        pairs.forEach(([src, dst]) => {
            const s = document.getElementById(src);
            const d = document.getElementById(dst);
            if (s && d) d.textContent = s.textContent;
        });
    };

    // Observe stat changes for mobile sync
    const statObserver = new MutationObserver(syncStats);
    ['stat-series', 'stat-complete', 'stat-incomplete'].forEach(id => {
        const el = document.getElementById(id);
        if (el) statObserver.observe(el, { childList: true, characterData: true, subtree: true });
    });
});
