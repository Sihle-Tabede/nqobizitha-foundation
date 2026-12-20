/**
 * Colours come from src/styles/tokens.css as RGB channels. The <alpha-value>
 * placeholder is what makes utilities such as bg-primary-950/90 work; without it
 * Tailwind drops those classes silently and text ends up unreadable.
 */
const token = name => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: token('primary-50'),
          100: token('primary-100'),
          600: token('primary-600'),
          700: token('primary-700'),
          900: token('primary-900'),
          950: token('primary-950'),
          DEFAULT: token('primary-700'),
          foreground: token('ink-inverse'),
        },
        accent: {
          50: token('accent-50'),
          100: token('accent-100'),
          600: token('accent-600'),
          700: token('accent-700'),
          DEFAULT: token('accent'),
          foreground: token('ink'),
        },
        secondary: token('secondary'),
        background: token('background'),
        surface: {
          DEFAULT: token('surface'),
          muted: token('surface-muted'),
          inverse: token('primary-950'),
        },
        border: {
          DEFAULT: token('border'),
          strong: token('border-strong'),
          inverse: token('border-inverse'),
        },
        ink: {
          DEFAULT: token('ink'),
          muted: token('ink-muted'),
          inverse: token('ink-inverse'),
          'inverse-muted': token('ink-inverse-muted'),
        },
        success: {
          DEFAULT: token('success'),
          foreground: token('ink-inverse'),
          50: token('success-50'),
        },
        warning: {
          DEFAULT: token('warning'),
          foreground: token('ink-inverse'),
          50: token('warning-50'),
        },
        danger: {
          DEFAULT: token('danger'),
          foreground: token('ink-inverse'),
          50: token('danger-50'),
        },
        info: {
          DEFAULT: token('info'),
          foreground: token('ink-inverse'),
          50: token('info-50'),
        },
        preview: {
          DEFAULT: token('preview'),
          foreground: token('ink-inverse'),
          50: token('preview-50'),
        },
        focus: token('focus-ring'),
        // The logo's own colours, used only by Emblem.jsx and Logo.jsx in src/components.
        logo: {
          green: token('logo-green'),
          gold: token('logo-gold'),
          bronze: token('logo-bronze'),
        },
      },
      fontFamily: {
        sans: ['var(--font-body)'],
        display: ['var(--font-display)'],
      },
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.25rem' }],
        sm: ['0.9375rem', { lineHeight: '1.5rem' }],
        base: ['1rem', { lineHeight: '1.65rem' }],
        lg: ['1.125rem', { lineHeight: '1.8rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '1.95rem' }],
        '3xl': ['clamp(1.625rem, 2.6vw, 2.125rem)', { lineHeight: '1.2' }],
        '4xl': ['clamp(2rem, 4vw, 3rem)', { lineHeight: '1.12' }],
        '5xl': ['clamp(2.5rem, 5.4vw, 4.25rem)', { lineHeight: '1.05' }],
      },
      // One radius for controls, one for surfaces. Everything else is square or round.
      borderRadius: {
        sm: '0.5rem',
        md: '0.75rem',
        lg: '0.75rem',
        xl: '0.75rem',
        card: '0.75rem',
        panel: '0.75rem',
        full: '9999px',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        modal: 'var(--shadow-modal)',
      },
      // The times and the curve live in src/styles/tokens.css, next to the colours.
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        reveal: 'var(--duration-reveal)',
        slide: 'var(--duration-slide)',
      },
      transitionTimingFunction: {
        editorial: 'var(--ease-editorial)',
      },
    },
  },
  plugins: [],
}
