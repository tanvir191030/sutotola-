'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type LightMode = 'day' | 'evening' | 'night';

interface ThemeContextValue {
  light: LightMode;
  /** Backwards-compatible alias ('dark' when night, 'light' when day/evening) */
  theme: 'dark' | 'light';
  mounted: boolean;
  setLight: (mode: LightMode) => void;
  cycleLight: () => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'sutotola_light_v2';
const ORDER: readonly LightMode[] = ['night', 'day', 'evening'];

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyLightToDom(mode: LightMode) {
  const root = document.documentElement;
  root.setAttribute('data-light', mode);
  if (mode === 'night') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}

function runWithViewTransition(fn: () => void) {
  if (
    typeof document !== 'undefined' &&
    'startViewTransition' in document &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    try {
      const vt = (
        document as Document & {
          startViewTransition: (cb: () => void) => {
            ready?: Promise<void>;
            finished?: Promise<void>;
          };
        }
      ).startViewTransition(fn);
      vt?.ready?.catch(() => {});
      vt?.finished?.catch(() => {});
    } catch {
      fn();
    }
  } else {
    fn();
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [light, setLightState] = useState<LightMode>('night');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const initial: LightMode =
        saved === 'day' || saved === 'evening' || saved === 'night' ? saved : 'night';
      setLightState(initial);
      applyLightToDom(initial);
    } catch {
      applyLightToDom('night');
    }
    setMounted(true);
  }, []);

  const setLight = useCallback((mode: LightMode) => {
    runWithViewTransition(() => {
      setLightState(mode);
      applyLightToDom(mode);
    });
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const cycleLight = useCallback(() => {
    setLightState((prev) => {
      const next = ORDER[(ORDER.indexOf(prev) + 1) % ORDER.length];
      runWithViewTransition(() => {
        applyLightToDom(next);
      });
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleTheme = cycleLight;
  const theme: 'dark' | 'light' = light === 'night' ? 'dark' : 'light';

  return (
    <ThemeContext.Provider
      value={{ light, theme, mounted, setLight, cycleLight, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
