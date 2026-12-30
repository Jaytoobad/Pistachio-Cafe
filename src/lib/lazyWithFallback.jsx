// src/lib/lazyWithFallback.jsx
//
// Wraps a dynamic import() so that a failed lazy chunk (vite:preloadError or
// any chunk-load failure) reloads the page once per minute. A timestamp in
// sessionStorage bounds the reloads: after one reload, further failures within
// 60 seconds throw straight to the error UI instead of reloading again, so a
// persistently broken chunk never loops. After 60 seconds a new reload is
// allowed, giving a later deployment a chance to recover without clearing
// anything manually.

import { lazy } from 'react';

const RELOAD_KEY = 'pistachio:chunk-reloaded-at';

export function lazyWithFallback(importFn) {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (err) {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      if (Date.now() - last > 60000) {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
      throw err;
    }
  });
}
