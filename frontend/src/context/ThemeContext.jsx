
import {
  createContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';

import {
  getStorageItem,
  setStorageItem,
} from '../utils/storage';

const THEME_KEY = 'erp_theme';

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = getStorageItem(THEME_KEY, 'light');

    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;

    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;

    setStorageItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((previousTheme) =>
      previousTheme === 'light' ? 'dark' : 'light'
    );
  }, []);

  const setLightTheme = useCallback(() => {
    setTheme('light');
  }, []);

  const setDarkTheme = useCallback(() => {
    setTheme('dark');
  }, []);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      setLightTheme,
      setDarkTheme,
      isDark: theme === 'dark',
    }),
    [theme, toggleTheme, setLightTheme, setDarkTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
