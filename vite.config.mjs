import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';
import { documentation, sitePages } from './docs/pages.mjs';

export default defineConfig(({ mode }) => ({
    root: 'web',
    base: './',
    plugins: [tailwindcss(), documentation(mode === 'docs')],
    server: {
        fs: {
            allow: [resolve('web'), resolve('node_modules'), resolve('docs')],
            deny: ['.env', '.env.*', '**/api-stats.json', '**/*.{crt,pem}', '**/.git/**']
        }
    },
    build: {
        outDir: mode === 'docs' ? '../build/docs' : '../dist',
        emptyOutDir: true,
        copyPublicDir: mode !== 'docs',
        rolldownOptions: {
            input: (mode === 'docs' ? Object.keys(sitePages) : ['index.html', 'documentation.html', 'monitoring.html'])
                .map(name => resolve('web', name))
        }
    }
}));
