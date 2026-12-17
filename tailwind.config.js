/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        card: 'var(--card)',
        card2: 'var(--card2)',
        primary: 'var(--primary)',
        accent: 'var(--accent)',
        title: 'var(--title)',
        base: 'var(--text)',
        muted: 'var(--muted)',
        line: 'var(--border)',
      },
      boxShadow: {
        glow: '0 0 24px var(--glow)',
      },
    },
  },
  plugins: [],
};
