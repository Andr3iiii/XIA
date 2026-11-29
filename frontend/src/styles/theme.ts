import { extendTheme } from '@mui/joy/styles';

/**
 * StrandPath XAI Design System Theme
 * Bright Light Palette: Crimson Red, Neutral Gray, Clean White + Warm Gold/Amber Accent.
 */
export const appTheme = extendTheme({
  fontFamily: {
    display: 'Inter, system-ui, -apple-system, sans-serif',
    body: 'Inter, system-ui, -apple-system, sans-serif',
    code: 'JetBrains Mono, ui-monospace, monospace',
  },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#dc2626',
          600: '#b91c1c',
          700: '#991b1b',
          800: '#7f1d1d',
          900: '#450a0a',
          solidBg: '#b91c1c',
          solidHoverBg: '#991b1b',
          solidActiveBg: '#7f1d1d',
          outlinedColor: '#b91c1c',
          outlinedBorder: '#fecaca',
          outlinedHoverBg: '#fef2f2',
          softBg: '#fef2f2',
          softColor: '#991b1b',
          softHoverBg: '#fee2e2',
        },
        neutral: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
        },
        background: {
          body: '#f6f7f9',
          surface: '#ffffff',
          level1: '#f4f4f5',
          level2: '#e4e4e7',
        },
      },
    },
  },
  radius: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '10px',
    xl: '12px',
  },
  components: {
    JoyButton: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: '8px',
        },
      },
    },
    JoyInput: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
        },
      },
    },
    JoySelect: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
        },
      },
    },
  },
});

export const CHART_COLORS = {
  primary: '#b91c1c',      // Deep Crimson Red
  primaryDeep: '#991b1b',  // Rich Dark Crimson
  primarySoft: '#f97316',  // Warm Orange
  accent: '#f59e0b',       // Bright Amber / Gold
  accentLight: '#fbbf24',  // Sunny Gold
  blue: '#2563eb',         // Royal Blue
  teal: '#06b6d4',         // Bright Cyan / Teal
  violet: '#8b5cf6',       // Vivid Violet
  emerald: '#10b981',      // Fresh Emerald Green
  rose: '#f43f5e',         // Bright Rose
  sky: '#38bdf8',          // Light Sky Blue
};
