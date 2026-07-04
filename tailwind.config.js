/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg-primary)',
        surface: 'var(--surface)',
        border: 'var(--border)',
        text: 'var(--text-primary)',
        muted: 'var(--text-muted)',
        accent: 'var(--accent)',
        positive: 'var(--positive)',
        negative: 'var(--negative)',
        'action-hit': 'var(--action-hit)',
        'action-stand': 'var(--action-stand)',
        'action-split': 'var(--action-split)',
        'action-double': 'var(--action-double)',
        'action-surrender': 'var(--action-surrender)',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        'count': ['clamp(4rem, 12vw, 8rem)', { lineHeight: '1', fontWeight: '700' }],
      },
    },
  },
  plugins: [],
}
