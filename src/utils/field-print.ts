import {textFor} from './text-for';
export type PrintTheme = 'light' | 'dark';

export const FIELD_PRINTS = {
  light: { small: '/images/valley-paper-770.webp', wide: '/images/valley-paper-1440.webp' },
  dark: { small: '/images/valley-night-field-770.webp', wide: '/images/valley-night-field-1440.webp' },
} as const;

export const FIELD_PRINT_NARROW = '(max-width: 800px)';
export const FIELD_PRINT_ALT = '红围巾旅人眺望河对岸的村庄';

const ready = new Map<string, Promise<HTMLImageElement>>();

export function decodePrint(theme: PrintTheme, small: boolean, priority: 'high' | 'low' = 'high') {
  const url = FIELD_PRINTS[theme][small ? 'small' : 'wide'];
  const known = ready.get(url);
  if (known) return known;
  const image = new Image(1440, 480);
  image.alt = textFor(FIELD_PRINT_ALT);
  image.className = 'valley-print';
  image.fetchPriority = priority;
  image.decoding = 'async';
  image.src = url;
  const pending = image.decode().then(() => image).catch((error) => {
    ready.delete(url);
    throw error;
  });
  ready.set(url, pending);
  return pending;
}
