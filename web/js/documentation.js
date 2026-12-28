document.getElementById('close').onclick = () => window.close();
// Smooth scrolling for navigation
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// Highlight active section
const sections = document.querySelectorAll('section[id]');
const navItems = document.querySelectorAll('.toc-item');

window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        if (scrollY >= (sectionTop - 100)) {
            current = section.getAttribute('id');
        }
    });

    navItems.forEach(item => {
        item.classList.remove('text-emerald-500');
        if (item.getAttribute('href') === `#${current}`) {
            item.classList.add('text-emerald-500');
        }
    });
});
