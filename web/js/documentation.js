import './accent.js';

document.getElementById('close').onclick = () => window.close();

// Keep native fragment navigation and browser history when following a guide link.
const headings = [...document.querySelectorAll('article h2')];
const links = document.querySelectorAll('.contents-nav a');
function highlightSection() {
    const current = headings.findLast(heading => heading.getBoundingClientRect().top <= 32);
    for (const link of links) {
        if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
}
highlightSection();
window.addEventListener('scroll', highlightSection);
