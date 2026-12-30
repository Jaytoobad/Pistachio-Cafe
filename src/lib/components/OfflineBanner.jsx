import { useState, useEffect } from 'react';

// Shows a non-dismissible banner while the browser reports no network
// connection. It clears itself as soon as `navigator.onLine` flips back to
// true, so it never persists after reconnecting.
export function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '8px 16px',
        background: '#7A5C37',
        color: '#fff',
        fontSize: '0.85rem',
        lineHeight: 1.4,
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      <span>You appear to be offline. Some features may not work until you reconnect.</span>
      <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>Reconnecting\u2026</span>
    </div>
  );
}
