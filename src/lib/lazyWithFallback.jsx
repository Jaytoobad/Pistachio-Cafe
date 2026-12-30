// src/lib/lazyWithFallback.jsx
//
// Wraps a dynamic import() so that a failed lazy chunk (vite:preloadError or
// any chunk-load failure) reloads the page exactly once. sessionStorage is
// used so a repeatedly failing chunk never reloads forever - after the first
// reload the error is re-thrown and the normal error UI takes over.

import { lazy } from 'react';

const RELOAD_FLAG = 'pistachio:chunk-reloaded';

export function lazyWithFallback(importFn) {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (err) {
      if (sessionStorage.getItem(RELOAD_FLAG) !== '1') {
        sessionStorage.setItem(RELOAD_FLAG, '1');
        window.location.reload();
      }
      throw err;
    }
  });
}
