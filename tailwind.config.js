module.exports = {
    content: ['./web/*.html', './web/js/*.js'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                'primary': {
                    50: '#ecfdf5',
                    100: '#d1fae5',
                    200: '#a7f3d0',
                    300: '#6ee7b7',
                    400: '#34d399',
                    500: '#10b981',
                    600: '#059669',
                    700: '#047857',
                    800: '#065f46',
                    900: '#064e3b'
                },
                'surface': {
                    50: '#f9fafb',
                    100: '#f3f4f6',
                    200: '#e5e7eb',
                    300: '#d1d5db',
                    400: '#9ca3af',
                    500: '#6b7280',
                    600: '#4b5563',
                    700: '#374151',
                    800: '#1f2937',
                    900: '#111827',
                    950: '#0a0a0a'
                },
                'plex': '#9B59B6',
                'plex-primary': '#10b981',
                'plex-dark': '#111827',
                'plex-darker': '#0a0a0a',
                'plex-gray': '#374151',
                'plex-light': '#9ca3af',
                'plex-white': '#f9fafb',
                'app-dark': '#111827',
                'app-darker': '#0a0a0a',
                'app-gray': '#374151',
                'app-light': '#9ca3af',
                'app-white': '#f9fafb'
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
                'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
                'fade-in': 'fade-in 0.4s ease-out',
                'slide-up': 'slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
                'shimmer': 'shimmer 2s linear infinite',
            },
            keyframes: {
                'glow-pulse': {
                    '0%, 100%': { opacity: '0.4' },
                    '50%': { opacity: '0.7' },
                },
                'fade-in': {
                    '0%': { opacity: '0', transform: 'translateY(8px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'slide-up': {
                    '0%': { opacity: '0', transform: 'translateY(24px) scale(0.96)' },
                    '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
                },
                'shimmer': {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
            }
        }
    }
};
