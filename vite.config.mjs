import { defineConfig } from 'vite';
import tailwindcss from 'tailwindcss';
import { resolve } from 'node:path';

export default defineConfig({
    root: 'web',
    base: './',
    css: { postcss: { plugins: [tailwindcss('./tailwind.config.js')] } },
    server: {
        fs: {
            allow: [resolve('web'), resolve('node_modules')],
            deny: ['.env', '.env.*', '**/api-stats.json', '**/*.{crt,pem}', '**/.git/**']
        }
    },
    build: {
        outDir: '../dist',
        emptyOutDir: true,
        rolldownOptions: {
            input: ['index', 'documentation', 'monitoring'].map(name => resolve(`web/${name}.html`))
        }
    }
});
