/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Design tokens from PRD
        'bg-primary-light': '#FFFFFF',
        'bg-primary-dark': '#0A0E1A',
        'bg-secondary-light': '#F5F7FA',
        'bg-secondary-dark': '#111827',
        'bg-tertiary-light': '#E8ECF1',
        'bg-tertiary-dark': '#1E293B',
        'text-primary-light': '#0F172A',
        'text-primary-dark': '#F1F5F9',
        'text-secondary-light': '#64748B',
        'text-secondary-dark': '#94A3B8',
        'accent-blue-light': '#0066FF',
        'accent-blue-dark': '#3B82F6',
        'accent-green-light': '#16A34A',
        'accent-green-dark': '#22C55E',
        'accent-amber-light': '#D97706',
        'accent-amber-dark': '#F59E0B',
        'accent-orange-light': '#EA580C',
        'accent-orange-dark': '#F97316',
        'accent-red-light': '#DC2626',
        'accent-red-dark': '#EF4444',
        'accent-purple-light': '#7C3AED',
        'accent-purple-dark': '#A78BFA',
      },
      fontFamily: {
        'sf-display': ['SF Pro Display', 'System'],
        'sf-text': ['SF Pro Text', 'System'],
        'sf-mono': ['SF Mono', 'Courier New', 'monospace'],
      },
      borderRadius: {
        card: '16px',
        button: '12px',
      },
      spacing: {
        'screen-edge': '16px',
        'card-pad': '16px',
      },
    },
  },
  plugins: [],
};
