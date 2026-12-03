export type Theme = 'dark' | 'light';

export const THEME_KEY = 'build-armoury.theme';

export function readTheme(storage: Pick<Storage, 'getItem'> = localStorage): Theme {
  try {
    return storage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Set data-theme on <html> and remember the choice. Storage failures are ignored. */
export function applyTheme(
  theme: Theme,
  root: HTMLElement = document.documentElement,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  root.dataset.theme = theme;
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: theme just won't persist */
  }
}
