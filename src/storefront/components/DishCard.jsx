import React, { useState } from 'react';
import { formatMoney } from '../../lib/format';
import { imageExists } from '../lib/images';
import { photoSet, tagsOf } from '../lib/menuGroups';
import { useCart } from '../context/CartContext';
import SafeImg from './SafeImg';

// One small icon for the "no photo" tile. No words: the tile is a
// placeholder, not a sentence.
function DishIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 3v7a3 3 0 0 0 3 3h0a3 3 0 0 0 3-3V3" />
      <path d="M7 13v2a4 4 0 0 0 4 4h2a4 4 0 0 0 4-4v-2" />
      <path d="M17 3v4a3 3 0 0 0 3 3h0V3" />
    </svg>
  );
}

// Badges are shown only when they are true for the dish.
function badgesFor(dish) {
  const tags = tagsOf(dish);
  const badges = [];
  if (dish.is_featured || tags.includes('popular')) badges.push('Popular');
  if (tags.includes('when-available')) badges.push('When available');
  if (tags.includes('spicy')) badges.push('Spicy');
  if (tags.some((tag) => /vegetarian/.test(tag))) badges.push('Vegetarian');
  if (dish.is_available === false) badges.push('Sold out');
  return badges;
}

// `variants` (optional) is a list of { dish, label } size choices. The card
// shows the chosen size's price and adds that exact dish to the cart.
// `compact` renders a single row (photo, name, price, add) for phone menus.
export default function DishCard({ dish, variants = null, sizeLabel = null, displayName = null, onAdd, onQuickView, onPreview, compact = false }) {
  const { items, updateQty, remove } = useCart();
  const [photoBroken, setPhotoBroken] = useState(false);
  const [chosen, setChosen] = useState(0);
  const [expanded, setExpanded] = useState(false);

  if (!dish || !dish.id) return null;

  const active = variants ? variants[Math.min(chosen, variants.length - 1)].dish : dish;
  const soldOut = active.is_available === false;
  const price = Number(active.price || 0);
  const badges = badgesFor(active);
  const photoData = active.image_url && !photoBroken && imageExists(active.image_url) ? photoSet(active.image_url) : null;
  const name = displayName || active.name;

  // The cart line for this dish. The id is the link; the name is a fallback so
  // a card keeps its stepper when live rows replace the sample rows.
  const cartLine = items.find((item) => item.dish_id === active.id || item.name === active.name);
  const qty = cartLine ? Number(cartLine.qty) : 0;

  const handleAdd = () => { if (onAdd) onAdd(active, 1); };
  const handleMore = () => {
    if (cartLine) updateQty(cartLine.dish_id, qty + 1);
    else if (onAdd) onAdd(active, 1);
  };
  const handleLess = () => {
    if (!cartLine) return;
    if (qty <= 1) remove(cartLine.dish_id);
    else updateQty(cartLine.dish_id, qty - 1);
  };

  const photo = photoData ? (
    <SafeImg
      className="dish-image"
      src={photoData.src}
      srcSet={photoData.srcSet}
      sizes="(min-width: 1100px) 22vw, (min-width: 700px) 30vw, 46vw"
      alt=""
      loading="lazy"
      decoding="async"
      onPreview={(src, label) => onPreview && onPreview(src, label)}
    />
  ) : (
    <span className="dish-photo-missing" aria-hidden="true"><DishIcon /></span>
  );

  const badgeRow = badges.length > 0 ? (
    <span className="dish-badges">
      {badges.map((badge) => (
        <span key={badge} className={`dish-badge${badge === 'Sold out' ? ' dish-badge--soldout' : ''}${badge === 'Popular' ? ' dish-badge--popular' : ''}`}>{badge}</span>
      ))}
    </span>
  ) : null;

  return (
    <article className={`dish-card${compact ? ' dish-card--compact' : ''}${soldOut ? ' dish-card--soldout' : ''}`}>
      {onQuickView ? (
        <button type="button" className="dish-media" onClick={() => onQuickView(active)} aria-label={`See details for ${name}`}>
          {photo}
          {badgeRow}
        </button>
      ) : (
        <div className="dish-media">{photo}{badgeRow}</div>
      )}

      <div className="dish-body">
        <h3 className="dish-name">{name}</h3>
        {active.description && !compact && (
          <>
            <p className={`dish-desc${expanded ? ' is-open' : ''}`}>{active.description}</p>
            {active.description.length > 60 && (
              <button
                type="button"
                className="dish-more"
                onClick={() => (onQuickView ? onQuickView(active) : setExpanded(!expanded))}
                aria-label={`${expanded ? 'Show less about' : 'Read more about'} ${name}`}
              >
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </>
        )}

        {variants && !compact && (
          <div className="dish-sizes" role="radiogroup" aria-label={`Size for ${name}`}>
            {variants.map((variant, index) => (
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
        )}

        <div className="dish-foot">
          <span className="dish-price">
            {formatMoney(price)}
            {sizeLabel && <span className="dish-unit">Size {sizeLabel}</span>}
            {!variants && /\(mini, per pc\)/.test(active.name) && <span className="dish-unit">mini, per piece</span>}
          </span>

          {soldOut ? (
            <button type="button" className="btn btn-outline dish-add-btn" disabled>Sold out</button>
          ) : qty > 0 ? (
            <div className="dish-stepper">
              <button type="button" onClick={handleLess} aria-label={`One less ${active.name}`}>&minus;</button>
              <span className="dish-stepper-count" aria-live="polite">{qty}</span>
              <button type="button" onClick={handleMore} aria-label={`One more ${active.name}`}>+</button>
            </div>
          ) : (
            <button type="button" className="btn btn-accent dish-add-btn" onClick={handleAdd}>Add</button>
          )}
        </div>
      </div>
    </article>
  );
}
