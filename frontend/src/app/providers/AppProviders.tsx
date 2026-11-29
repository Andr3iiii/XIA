import React from 'react';
import { CssVarsProvider } from '@mui/joy/styles';
import { appTheme } from '@/styles/theme';
import { ThemeSyncProvider } from '@/context/ThemeContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { DemoDataProvider } from '@/context/DemoDataContext';
import { AuthProvider } from '@/context/AuthContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <CssVarsProvider theme={appTheme} defaultMode="light">
      <ThemeSyncProvider>
        <NotificationProvider>
          <DemoDataProvider>
            <AuthProvider>{children}</AuthProvider>
          </DemoDataProvider>
        </NotificationProvider>
      </ThemeSyncProvider>
    </CssVarsProvider>
  );
};
