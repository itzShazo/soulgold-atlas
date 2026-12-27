/**
 * Global UI state context: theme (dark teal-slate default / warm retro light),
 * global Normal/Hard difficulty & Day/Night filters, Cmd/Ctrl+K palette toggle,
 * and entity detail drawer (Move / Ability / Item / TM/HM).
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { type Difficulty, type TimeOfDay } from './types';

export type ThemeMode = 'dark' | 'light';

export type EntityDrawerTarget =
  | { kind: 'move'; key: string }
  | { kind: 'ability'; key: string }
  | { kind: 'item'; key: string }
  | { kind: 'machine'; key: string };

interface UiContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  timeOfDay: TimeOfDay;
  setTimeOfDay: (t: TimeOfDay) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  entityDrawer: EntityDrawerTarget | null;
  openEntity: (target: EntityDrawerTarget) => void;
  closeEntity: () => void;
}

const UiContext = createContext<UiContextValue | null>(null);

const THEME_STORAGE_KEY = 'soulgold-atlas:theme';
const PREF_STORAGE_KEY = 'soulgold-atlas:prefs';

function readInitialTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function readPrefs(): { difficulty: Difficulty; timeOfDay: TimeOfDay } {
  try {
    const raw = localStorage.getItem(PREF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{ difficulty: Difficulty; timeOfDay: TimeOfDay }>;
      return {
        difficulty: parsed.difficulty === 'Hard' ? 'Hard' : 'Normal',
        timeOfDay: parsed.timeOfDay === 'Night' ? 'Night' : 'Day',
      };
    }
  } catch {
    // ignore
  }
  return { difficulty: 'Normal', timeOfDay: 'Day' };
}

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [prefs, setPrefs] = useState(readPrefs);
  const [searchOpen, setSearchOpen] = useState(false);
  const [entityDrawer, setEntityDrawer] = useState<EntityDrawerTarget | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#09161b' : '#eee8d7');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    const onHash = () => {
      setEntityDrawer(null);
      setSearchOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (entityDrawer) {
          setEntityDrawer(null);
        } else if (searchOpen) {
          setSearchOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entityDrawer, searchOpen]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setDifficulty = useCallback((difficulty: Difficulty) => {
    setPrefs((prev) => ({ ...prev, difficulty }));
  }, []);

  const setTimeOfDay = useCallback((timeOfDay: TimeOfDay) => {
    setPrefs((prev) => ({ ...prev, timeOfDay }));
  }, []);

  const openEntity = useCallback((target: EntityDrawerTarget) => {
    setEntityDrawer(target);
  }, []);

  const closeEntity = useCallback(() => {
    setEntityDrawer(null);
  }, []);

  return (
    <UiContext.Provider
      value={{
        theme,
        toggleTheme,
        difficulty: prefs.difficulty,
        setDifficulty,
        timeOfDay: prefs.timeOfDay,
        setTimeOfDay,
        searchOpen,
        setSearchOpen,
        entityDrawer,
        openEntity,
        closeEntity,
      }}
    >
      {children}
    </UiContext.Provider>
  );
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi must be used inside UiProvider');
  return ctx;
}
