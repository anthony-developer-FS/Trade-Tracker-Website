import { browser } from '$app/env';

/**
 * Night mode. The theme is <html data-theme="light|dark">; the dark color
 * tokens live in styles/themes/popmarket.css. app.html sets the first value
 * before paint; this keeps it in step afterwards.
 */
const STORAGE_KEY = 'tradelab-theme';

type Theme = 'light' | 'dark';

function saved(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null; // storage blocked (private mode, strict settings)
  }
}

class ThemeState {
  current = $state<Theme>('light');
  /** A page can pin a theme (the landing page is always light). Returns a function that lifts the pin. */
  locked = $state<Theme | null>(null);

  lock(theme: Theme): () => void {
    this.locked = theme;
    document.documentElement.setAttribute('data-theme', theme);
    return () => {
      this.locked = null;
      document.documentElement.setAttribute('data-theme', this.current);
    };
  }

  init(): () => void {
    if (!browser) return () => {};
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (theme: Theme) => {
      this.current = theme;
      document.documentElement.setAttribute('data-theme', this.locked ?? theme);
    };
    apply(saved() ?? (query.matches ? 'dark' : 'light'));

    // Follow the system setting until the visitor picks a theme themselves.
    const onSystem = (event: MediaQueryListEvent) => {
      if (!saved()) apply(event.matches ? 'dark' : 'light');
    };
    // Keep other open tabs in step.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && saved()) apply(saved()!);
    };
    query.addEventListener('change', onSystem);
    window.addEventListener('storage', onStorage);
    return () => {
      query.removeEventListener('change', onSystem);
      window.removeEventListener('storage', onStorage);
    };
  }

  toggle(): void {
    const next: Theme = this.current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies to this page; it just won't be remembered.
    }
    this.current = next;
    document.documentElement.setAttribute('data-theme', this.locked ?? next);
  }
}

export const theme = new ThemeState();
