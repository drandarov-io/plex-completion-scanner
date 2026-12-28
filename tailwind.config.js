const { neutral } = require('tailwindcss/colors');

const surface = {
    ...neutral,
    300: '#d4d4d6',
    400: '#b2b2b6',
    500: '#98989e',
    700: '#39393d',
    800: '#1c1c1e',
    900: '#141416',
    950: '#101011'
};

module.exports = {
    content: ['./web/*.html', './web/js/*.js'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: {
                    400: 'var(--accent-light)',
                    500: 'rgb(var(--accent-rgb) / <alpha-value>)',
                    600: 'rgb(var(--accent-rgb) / <alpha-value>)'
                },
                'on-accent': 'var(--on-accent)',
                surface,
                gray: surface,
                'plex': 'var(--accent-text)',
                'plex-dark': surface[900],
                'plex-darker': surface[950],
                'plex-gray': surface[700],
                'plex-light': surface[400],
                'plex-white': surface[100],
                'app-white': surface[100]
            },
            textColor: {
                'primary-500': 'rgb(var(--accent-readable) / <alpha-value>)',
                'plex-gray': surface[500],
                'surface-600': surface[500]
            },
            fontWeight: {
                bold: '600'
            },
            fontFamily: {
                'sans': ['DM Sans Variable', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif']
            },
            backdropBlur: {
                'xs': '2px',
                'glass': '20px'
            },
            borderRadius: {
                'glass': '16px',
                '2xl': '1rem',
                '3xl': '1.5rem'
            },
            animation: {
                'fade-in': 'fade-in 0.18s ease-out',
                'slide-up': 'slide-up 0.18s ease-out'
            },
            keyframes: {
                'fade-in': {
                    from: { opacity: '0' }
                },
                'slide-up': {
                    from: { opacity: '0', transform: 'translateY(4px)' }
                }
            }
        }
    }
};
