import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { Marked } from 'marked';
import { normalizePath } from 'vite';

export const sitePages = {
    'index.html': ['User guide', 'docs/GUIDE.md'],
    'install.html': ['Installation', 'docs/INSTALL.md'],
    'home-assistant.html': ['Home Assistant', 'series-complete-plex/DOCS.md'],
    'security.html': ['Security', 'SECURITY.md']
};

const repository = 'https://github.com/drandarov-io/plex-completion-scanner';
const template = resolve('web/documentation.html');

function render(html, page, site, dev) {
    const [title, source] = sitePages[page];
    const sections = [];
    const links = Object.entries(sitePages).map(([file, [label]]) =>
        `<a href="./${file}"${file === page ? ' aria-current="page"' : ''}>${label}</a>`);

    // Only the checked-in guides are compiled. Resolve their relative links from the Markdown file.
    const markdown = new Marked({
        renderer: {
            heading({ depth, text, tokens }) {
                const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
                if (depth === 2) sections.push(`<a href="#${id}">${text}</a>`);
                return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
            }
        },
        walkTokens(token) {
            if (!['link', 'image'].includes(token.type) || /^(?:https?:|#)/.test(token.href)) return;
            const [file, fragment] = token.href.split('#');
            const path = posix.join(posix.dirname(source), file);
            if (token.type === 'image') {
                token.href = dev ? `/@fs/${normalizePath(resolve(path))}` : `../${path}`;
                return;
            }
            const target = Object.entries(sitePages).find(([, [, src]]) => src === path);
            token.href = (site && target ? `./${target[0]}` : `${repository}/blob/main/${path}`) +
                (fragment ? `#${fragment}` : '');
        }
    });
    const content = markdown.parse(readFileSync(source, 'utf8'));
    return html.replace('<!--title-->', title)
        .replace('<!--pages-->', site ? links.join('') : '<button id="close" type="button">Close guide</button>')
        .replace('<!--sections-->', sections.join(''))
        .replace('<!--script-->', site ? '' : '<script type="module" src="./js/documentation.js"></script>')
        .replace('<!--article-->', () => content);
}

export function documentation(site) {
    // Give Vite one HTML entry per static page without duplicating the app's layout.
    const entries = new Map(Object.keys(sitePages).map(file => [normalizePath(resolve('web', file)), file]));
    return {
        name: 'scanner-documentation',
        enforce: 'pre',
        resolveId(id) {
            if (site && entries.has(normalizePath(id))) return normalizePath(id);
        },
        load(id) {
            if (site && entries.has(id)) return readFileSync(template, 'utf8');
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html, { filename, server }) {
                if (site) return render(html, entries.get(normalizePath(filename)), true, false);
                if (resolve(filename) === template) return render(html, 'index.html', false, !!server);
            }
        }
    };
}
