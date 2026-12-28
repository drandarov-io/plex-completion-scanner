import {
    createIcons, AlertTriangle, BarChart3, CheckCircle, Check, CircleDot, ClipboardList,
    Database, Download, Film, Layers, RefreshCw, Search, Settings2, Settings, SlidersHorizontal, Star
} from 'lucide';

const icons = {
    AlertTriangle, BarChart3, CheckCircle, Check, CircleDot, ClipboardList,
    Database, Download, Film, Layers, RefreshCw, Search, Settings2, Settings, SlidersHorizontal, Star
};

// Only replace newly inserted placeholders, never the SVGs created by Lucide.
const observer = new MutationObserver(records => {
    for (const record of records) {
        for (const node of record.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE &&
                (node.matches('i[data-lucide]') || node.querySelector('i[data-lucide]'))) {
                createIcons({ icons });
                return;
            }
        }
    }
});
createIcons({ icons });
observer.observe(document.body, { childList: true, subtree: true });
