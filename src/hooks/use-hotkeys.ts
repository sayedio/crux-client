'use client';

import { useEffect } from 'react';

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ||
    el.closest('[role="dialog"]') !== null
  );
}

interface Hotkeys {
  /** Fires on Cmd/Ctrl + K, even while typing. */
  onPalette: () => void;
  /** `G` then one key, e.g. `H`, `D`, `P`, `S`. */
  onGo: (key: string) => void;
  onNew: () => void;
  onFocusSearch: () => void;
  onHelp: () => void;
}

/**
 * Global keyboard shortcuts. Single keys are ignored while typing or while a dialog is open, so
 * they never fight with form input.
 */
export function useHotkeys({ onPalette, onGo, onNew, onFocusSearch, onHelp }: Hotkeys): void {
  useEffect(() => {
    let awaitingGo = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const reset = () => {
      awaitingGo = false;
      if (timer) clearTimeout(timer);
    };

    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        reset();
        onPalette();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;

      const key = e.key.toLowerCase();
      if (awaitingGo) {
        reset();
        if (['h', 'd', 'p', 's'].includes(key)) {
          e.preventDefault();
          onGo(key.toUpperCase());
        }
        return;
      }
      if (key === 'g') {
        awaitingGo = true;
        timer = setTimeout(reset, 1200);
      } else if (key === 'n') {
        e.preventDefault();
        onNew();
      } else if (key === '/') {
        e.preventDefault();
        onFocusSearch();
      } else if (e.key === '?') {
        e.preventDefault();
        onHelp();
      }
    };

    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      reset();
    };
  }, [onPalette, onGo, onNew, onFocusSearch, onHelp]);
}
