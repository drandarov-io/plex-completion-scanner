// CRITICAL FIX: Direct button handlers
(function() {
    // Single global click handler for data-action attributes (modal close, analytics close, etc.)
    document.addEventListener('click', function(e) {
        const target = e.target.closest('[data-action]');
        if (!target) return;

        const action = target.dataset.action;

        switch(action) {
            case 'close-modal': {
                const modal = target.closest('.fixed:not(#advanced-search-panel)');
                if (modal) modal.remove();
                break;
            }
            case 'close-advanced-search':
                if (window.advancedSearch) {
                    window.advancedSearch.close();
                } else {
                    const panel = document.getElementById('advanced-search-panel');
                    if (panel) panel.classList.add('hidden');
                }
                break;

            case 'close-analytics':
                if (window.statisticsManager && window.statisticsManager.closeAnalytics) {
                    window.statisticsManager.closeAnalytics();
                } else {
                    const analyticsPage = document.getElementById('analytics-page');
                    if (analyticsPage) analyticsPage.classList.add('hidden');
                }
                break;

            case 'stop-batch-analysis':
                if (window.stopBatchAnalysis) window.stopBatchAnalysis();
                break;

            case 'close-export-manager':
                if (window.exportManager) {
                    window.exportManager.close();
                } else {
                    const exportModal = document.getElementById('export-modal');
                    if (exportModal) exportModal.classList.add('hidden');
                }
                break;

            case 'export-csv':
                if (window.exportManager) window.exportManager.exportCSV();
                break;

            case 'export-json':
                if (window.exportManager) window.exportManager.exportJSON();
                break;

            case 'export-html':
                if (window.exportManager) window.exportManager.exportHTML();
                break;

            case 'export-markdown':
                if (window.exportManager) window.exportManager.exportMarkdown();
                break;

            case 'export-all':
                if (window.exportManager) window.exportManager.exportAll();
                break;

            default:
                // Don't intercept data-actions handled by app.js or advanced-search.js
                return;
        }

        // Only prevent default/stop propagation for actions we handled
        e.preventDefault();
    });
    
})();