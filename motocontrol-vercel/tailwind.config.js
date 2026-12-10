/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        fondo: 'rgb(var(--color-fondo) / <alpha-value>)',
        superficie: 'rgb(var(--color-superficie) / <alpha-value>)',
        'texto-primario': 'rgb(var(--color-texto-primario) / <alpha-value>)',
        'texto-secundario': 'rgb(var(--color-texto-secundario) / <alpha-value>)',
        borde: 'rgb(var(--color-borde) / <alpha-value>)',
        'borde-enfoque': 'rgb(var(--color-borde-enfoque) / <alpha-value>)',
        'acento-primario': 'rgb(var(--color-acento-primario) / <alpha-value>)',
        'acento-rojo': 'rgb(var(--color-acento-rojo) / <alpha-value>)',
        'acento-verde': 'rgb(var(--color-acento-verde) / <alpha-value>)',
        'acento-amarillo': 'rgb(var(--color-acento-amarillo) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"SF Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      borderRadius: {
        card: '24px',
        btn: '14px',
        pill: '9999px',
      },
      boxShadow: {
        soft: '0 2px 12px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.03)',
        'soft-lg': '0 12px 32px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)',
        apple: '0 2px 12px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.03)',
        'apple-lg': '0 12px 32px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
