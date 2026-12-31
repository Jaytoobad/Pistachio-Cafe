import { useCallback, useEffect, useRef, useState } from 'react';
import './image-viewer.css';

// Lets visitors open any page photo full screen. Meal photos are left alone:
// they open the meal preview. Logos, links and hero scenery are skipped too.
const SKIP = '.dish-card, .dish-detail-overlay, .cart-drawer, header, footer, .px-stage, .px-arch-img, .track-illustration, a, button, .image-viewer';
const eligible = (img) => !img.closest(SKIP) && img.getBoundingClientRect().width >= 140;
const pagePhotos = () => [...document.querySelectorAll('.sf-root img')].filter(eligible);

export default function ImageViewer() {
  const [view, setView] = useState(null);
  const closeRef = useRef(null);
  const startX = useRef(null);

  const open = useCallback((img) => {
    const items = pagePhotos().map((el) => ({ el, src: el.currentSrc || el.src, alt: el.alt }));
    const index = items.findIndex((item) => item.el === img);
    if (index >= 0) setView({ items, index, from: img });
  }, []);
  const close = useCallback(() => setView((v) => { v?.from.focus?.(); return null; }), []);
  const step = useCallback((by) => setView((v) => v && { ...v, index: (v.index + by + v.items.length) % v.items.length }), []);

  useEffect(() => {
    const onClick = (e) => {
      if (e.target.closest?.('a, button, input, textarea, select, label, .image-viewer')) return;
      const img = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.tagName === 'IMG' && eligible(el));
      if (img) open(img);
    };
    const onKey = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.viewable) { e.preventDefault(); open(e.target); }
    };
    // Make photos reachable by keyboard and show they can be opened.
    const mark = () => pagePhotos().forEach((img) => {
      if (img.dataset.viewable) return;
      img.dataset.viewable = 'true';
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.closest('[aria-hidden="true"]')?.removeAttribute('aria-hidden');
      if (!img.alt) img.setAttribute('aria-label', 'View photo');
    });
    const observer = new MutationObserver(mark);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('load', mark, true);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    mark();
    return () => {
      observer.disconnect();
      document.removeEventListener('load', mark, true);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isOpen = Boolean(view);
  useEffect(() => {
    if (!isOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', onKey); };
  }, [isOpen, close, step]);

  if (!view) return null;
  const item = view.items[view.index];
  const many = view.items.length > 1;

  return (
    <div
      className="image-viewer"
      role="dialog"
      aria-modal="true"
      aria-label="Photo"
      onClick={close}
      onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - startX.current;
        if (many && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} type="button" className="image-viewer-btn image-viewer-close" onClick={close} aria-label="Close photo">&times;</button>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={item.src} alt={item.alt} />
        {item.alt && <figcaption>{item.alt}</figcaption>}
      </figure>
      {many && (
        <div className="image-viewer-nav" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="image-viewer-btn" onClick={() => step(-1)} aria-label="Previous photo">&lsaquo;</button>
          <span>{view.index + 1} / {view.items.length}</span>
          <button type="button" className="image-viewer-btn" onClick={() => step(1)} aria-label="Next photo">&rsaquo;</button>
        </div>
      )}
    </div>
  );
}
