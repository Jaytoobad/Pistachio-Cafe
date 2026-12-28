// Detail view opened when a dish card is tapped (mobile quick view).
// Shows the dish image, price, description and full add-to-cart controls
// so nothing is hidden behind a tap.
import React, { useState, useEffect, useRef } from 'react';
import { formatMoney } from '../../lib/format';
import { imageExists } from '../lib/images';
import { photoSet } from '../lib/menuGroups';

export default function DishDetailModal({ open, dish, onClose, onAdd }) {
  if (!open || !dish) return null;
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [extras, setExtras] = useState([]);
  const [chosen, setChosen] = useState(0);
  const sheetRef = useRef(null);

  const active = dish.variants ? dish.variants[Math.min(chosen, dish.variants.length - 1)].dish : dish;
  const price = Number(active.price || 0);
  const total = price * qty;
  const soldOut = active.is_available === false;
  const photoData = active.image_url && imageExists(active.image_url) ? photoSet(active.image_url) : null;

  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    const el = sheetRef.current;
    if (el) {
      const onTouchMove = (e) => { e.stopPropagation(); };
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      return () => {
        document.body.style.overflow = '';
        el.removeEventListener('touchmove', onTouchMove);
      };
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const toggleExtra = (e) => {
    if (extras.includes(e)) setExtras(extras.filter((x) => x !== e));
    else setExtras([...extras, e]);
  };

  const handleAdd = () => {
    onAdd(active, qty, extras, notes);
    onClose();
  };

  const photo = photoData ? (
    <img
      className="dish-detail-photo"
      src={photoData.src}
      srcSet={photoData.srcSet}
      sizes="(min-width: 900px) 420px, 100vw"
      alt={dish.name}
      loading="eager"
      decoding="async"
    />
  ) : (
    <div className="dish-detail-photo-missing" aria-hidden="true">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 3v7a3 3 0 0 0 3 3h0a3 3 0 0 0 3-3V3" />
        <path d="M7 13v2a4 4 0 0 0 4 4h2a4 4 0 0 0 4-4v-2" />
        <path d="M17 3v4a3 3 0 0 0 3 3h0V3" />
      </svg>
    </div>
  );

  const variantPicker = dish.variants && dish.variants.length > 1 ? (
    <div className="dish-detail-sizes" role="radiogroup" aria-label={`Size for ${dish.name}`}>
      {dish.variants.map((variant, index) => (
        <button
          key={variant.dish.id}
          type="button"
          role="radio"
          aria-checked={index === chosen}
          className={`dish-size${index === chosen ? ' is-active' : ''}`}
          onClick={() => setChosen(index)}
        >
          <span className="dish-size-label">{variant.label}</span>
          <span className="dish-size-price">{formatMoney(Number(variant.dish.price || 0))}</span>
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className="dish-detail-overlay" onClick={onClose}>
      <div
        className="dish-detail-sheet"
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Dish details"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="dish-detail-close" onClick={onClose} aria-label="Close">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12" />
            <path d="M18 6 6 18" />
          </svg>
        </button>

        <div className="dish-detail-body">
          <div className="dish-detail-media">{photo}</div>

          <div className="dish-detail-info">
            <h2 className="dish-detail-name">{dish.name}</h2>
            {variantPicker}
            <p className="dish-detail-price">{formatMoney(price)}</p>
            {dish.description && <p className="dish-detail-desc">{dish.description}</p>}

            <div className="dish-detail-qty">
              <span className="dish-detail-qty-label">Qty</span>
              <div className="dish-detail-qty-controls">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label="Decrease quantity"
                >
                  &minus;
                </button>
                <span className="dish-detail-qty-value">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            <div className="dish-detail-field">
              <label>Special instructions</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`dish-detail-add${soldOut ? ' dish-detail-add--soldout' : ''}`}
          onClick={handleAdd}
          disabled={soldOut}
        >
          {soldOut ? 'Sold out' : `Add to cart  \u2022  ${formatMoney(total)}`}
        </button>
      </div>
    </div>
  );
}
