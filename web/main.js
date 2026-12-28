import './js/icons.js';
import './js/base-path.js';
import './js/init-settings.js';
import './js/retry-manager.js';
import './js/retry-settings-ui.js';
import './js/export-manager.js';
import './js/statistics-manager.js';
import './js/websocket-client.js';
import './js/advanced-search.js';
import './js/app.js';
import './js/pdf-export.js';
import './js/actions.js';

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('empty-scan').addEventListener('click', window.handleScanLibrary);
});
