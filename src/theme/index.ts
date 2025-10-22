import { MD3DarkTheme, MD3LightTheme, configureFonts } from 'react-native-paper';

const fontConfig = configureFonts({
  config: {
    fontFamily: 'System',
  },
});

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#1d4ed8',
    secondary: '#0ea5e9',
    tertiary: '#38bdf8',
    background: '#f1f5f9',
    surface: '#ffffff',
    surfaceVariant: '#e2e8f0',
    outline: '#64748b',
  },
  fonts: fontConfig,
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#60a5fa',
    secondary: '#38bdf8',
    tertiary: '#0ea5e9',
    background: '#0f172a',
    surface: '#1e293b',
    surfaceVariant: '#334155',
    outline: '#94a3b8',
  },
  fonts: fontConfig,
};
