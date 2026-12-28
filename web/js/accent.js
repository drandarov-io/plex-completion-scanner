export const DEFAULT_ACCENT = '#e5a00d';
export const ACCENT_KEY = 'accentColor';
export let accentColor;

export function applyAccent(color) {
    const channels = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));

    // Choose the higher-contrast label using WCAG relative luminance.
    const [r, g, b] = channels.map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const light = (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05);

    // Preserve the chosen fill, but lighten dark text accents against the dark panels.
    const style = document.documentElement.style;
    const readable = luminance < 0.35 ? channels.map(c => Math.round(153 + c * 0.4)) : channels;
    style.setProperty('--accent-rgb', channels.join(' '));
    style.setProperty('--accent-readable', readable.join(' '));
    style.setProperty('--on-accent', light ? 'black' : 'white');
    // Near the contrast crossover, shade only away from the label color.
    style.setProperty('--accent-highlight', light ? '33%' : luminance < 0.08 ? '12%' : '0%');
    style.setProperty('--accent-shade', !light ? '24%' : luminance > 0.25 ? '10%' : '0%');
    accentColor = color;
}

try {
    const saved = localStorage.getItem(ACCENT_KEY);
    if (saved !== null && !/^#[\da-f]{6}$/i.test(saved)) throw new Error('Invalid saved accent color');
    applyAccent(saved ?? DEFAULT_ACCENT);
} catch (error) {
    console.warn('Could not load accent color:', error.message);
    applyAccent(DEFAULT_ACCENT);
}
