import React, { createContext, useContext, useEffect } from 'react';
import { useColorScheme } from '@mui/joy/styles';

interface ThemeContextValue {
  mode: 'light';
}

const ThemeContext = createContext<ThemeContextValue>({ mode: 'light' });

/**
 * Enforces the clean Light Theme (Red, Gray, White + Warm Gold Accent).
 */
export const ThemeSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setMode } = useColorScheme();

  useEffect(() => {
    setMode('light');
    document.documentElement.classList.remove('dark');
  }, [setMode]);

  return (
    <ThemeContext.Provider value={{ mode: 'light' }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
