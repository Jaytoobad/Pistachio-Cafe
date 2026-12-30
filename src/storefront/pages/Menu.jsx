/* global URLSearchParams */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../../lib/context/ToastContext';
import useDocumentTitle from '../../lib/hooks/useDocumentTitle';
import { useDishes } from '../hooks/useDishes';
import { useMenus } from '../hooks/useMenus';
import { formatMoney } from '../../lib/format';
import { groupDishes } from '../lib/menuGroups';
import { PISTACHIO_IN_STORE } from '../data/pistachioMenu';
import DishCard from '../components/DishCard';
import DishDetailModal from '../components/DishDetailModal';
import PreviewModal from '../components/PreviewModal';
import PageLoader from '../../lib/components/PageLoader';

const IN_STORE_BY_SLUG = { kernels: 'Kernels', 'assorted-chocolates': 'Assorted Chocolates' };

function InStoreCard({ item }) {
  return (
    <article className="instore-card">
      {item.image_url && <img src={item.image_url} alt="" loading="lazy" decoding="async" />}
      <div>
        <p className="instore-label">At the counter</p>
        <h3>{item.name}</h3>
        <p>{item.note}</p>
      </div>
    </article>
  );
}

export default function Menu() {
  useDocumentTitle('Menu | Pistachio Caf\u00e9');
  const { add, count, subtotal } = useCart();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [quickView, setQuickView] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const handlePreview = (src, label) => {
    setPreviewImage({ src, label });
  };
  const tabsRef = useRef(null);
  const [activeTab, setActiveTab] = useState('all');

  const { dishes, loading: dishesLoading, error: dishesError, retry: retryDishes } = useDishes(null);
  const { menus, loading: menusLoading, error: menusError, retry: retryMenus } = useMenus();

  const category = searchParams.get('category') || 'all';

  const sortedMenus = useMemo(
    () => menus.filter((m) => m.is_visible !== false).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    [menus],
  );

  const q = query.trim().toLowerCase();
  const visibleDishes = useMemo(
    () => dishes.filter((d) => d && (!q || `${d.name} ${d.description || ''}`.toLowerCase().includes(q))),
    [dishes, q],
  );

  // One section per menu category, in the menu's own order.
  const sections = useMemo(() => sortedMenus
    .filter((m) => category === 'all' || m.slug === category)
    .map((m) => ({ menu: m, entries: groupDishes(visibleDishes.filter((d) => d.menu_id === m.id)) }))
    .filter((s) => s.entries.length > 0 || (!q && IN_STORE_BY_SLUG[s.menu.slug])), [sortedMenus, visibleDishes, category, q]);

  const total = sections.reduce((n, s) => n + s.entries.length, 0);

  const choose = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category'); else next.set('category', slug);
    setSearchParams(next, { replace: true });
    setActiveTab(slug);
  };

  // Keep the active tab in view on small screens.
  useEffect(() => {
    const active = tabsRef.current && tabsRef.current.querySelector('[aria-pressed="true"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [category]);

  // Track scrolling: highlight the category tab whose section is in view.
  useEffect(() => {
    if (category !== 'all') return undefined;
    const observer = new window.IntersectionObserver((entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.boundingClientRect.y - a.boundingClientRect.y)[0];
      if (visible) {
        const slug = visible.target.id.replace(/^menu-/, '');
        if (slug && activeTab !== slug) setActiveTab(slug);
      }
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
    const ids = sortedMenus.map((m) => `menu-${m.slug}`);
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [category, sortedMenus, activeTab]);

  const addToCart = (d, qty) => {
    add({ id: d.id, name: d.name, price: d.price, image_url: d.image_url || null }, qty);
    showToast(`${d.name} added to cart`);
  };

  const menuNameFor = (dish) => {
    const m = menus.find((x) => x.id === dish.menu_id);
    return m ? m.name : '';
  };

  const loading = dishesLoading || menusLoading;
  const error = dishesError || menusError;

  if (error) {
    return (
      <div className="page">
        <div className="page-header"><h1>Our menu</h1></div>
        <p className="empty-state">We couldn't load the menu. <button className="btn btn-outline" onClick={() => { retryDishes(); retryMenus(); }}>Try again</button></p>
      </div>
    );
  }
  if (loading) return <PageLoader />;

  return (
    <div className={`min-h-dvh menu-page${count > 0 ? ' has-cart' : ''}`}>
      <section className="page-hero">
        <div className="container">
          <p className="page-hero-eyebrow">The full menu</p>
          <h1 className="page-hero-title">Our menu</h1>
          <p className="page-hero-desc">Breakfast, coffee, desserts, shisha and more. Order for pickup or delivery in Spintex.</p>
        </div>
      </section>

      <div className="menu-toolbar">
        <div className="container menu-toolbar-inner">
          <div className="menu-tabs" ref={tabsRef} role="group" aria-label="Menu categories">
            <button type="button" className="filter-pill" aria-pressed={activeTab === 'all'} onClick={() => choose('all')}>All</button>
            {sortedMenus.map((m) => (
              <button key={m.id} type="button" className="filter-pill" aria-pressed={activeTab === m.slug} onClick={() => choose(m.slug)}>{m.name}</button>
            ))}
          </div>
          <label className="menu-search" htmlFor="menu-search">
            <span className="visually-hidden">Search the menu</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input id="menu-search" name="menu-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the menu" autoComplete="off" />
          </label>
        </div>
      </div>

      <section className="section menu-sections">
        <div className="container">
          {sections.map(({ menu, entries }) => (
            <div className="menu-section" key={menu.id} id={`menu-${menu.slug}`}>
              {category === 'all' && (
                <header className="menu-section-head">
                  <h2>{menu.name}</h2>
                  <span>{entries.length} {entries.length === 1 ? 'item' : 'items'}</span>
                </header>
              )}
              <div className="dish-grid">
                {entries.map((entry) => (
<DishCard
                  key={entry.key}
                  dish={entry.dish}
                  variants={entry.variants}
                  sizeLabel={entry.sizeLabel}
                  displayName={entry.variants || entry.sizeLabel ? entry.base : null}
                  onAdd={addToCart}
                  onQuickView={setQuickView}
                  onPreview={handlePreview}
                />
                ))}
                {entries.length === 0 && PISTACHIO_IN_STORE.filter((x) => x.name && IN_STORE_BY_SLUG[menu.slug] && x.menu_id === `m-${menu.slug}`).map((item) => (
                  <InStoreCard key={item.name} item={item} />
                ))}
              </div>
            </div>
          ))}

          {total === 0 && !sections.some((s) => s.entries.length === 0) && (
            <div className="menu-empty" role="status">
              <h2>{q ? `Nothing matches \u201c${query.trim()}\u201d` : 'This part of the menu is being updated'}</h2>
              <p>{q ? 'Try a shorter word, or pick a category above.' : 'Please check back soon, or pick another category.'}</p>
              {q && <button type="button" className="btn btn-outline" onClick={() => setQuery('')}>Clear search</button>}
            </div>
          )}
        </div>
      </section>

      {quickView && (
        <DishDetailModal open={!!quickView} dish={quickView} menuName={menuNameFor(quickView)} onClose={() => setQuickView(null)} onAdd={addToCart} />
      )}
      {previewImage && (
        <PreviewModal isOpen={true} onClose={() => setPreviewImage(null)} src={previewImage.src} alt={previewImage.label} />
      )}

      {count > 0 && (
        <div className="sticky-cart-bar">
          <div className="sticky-text">
            <div className="sticky-count">{count} {count === 1 ? 'item' : 'items'}</div>
            <div className="sticky-total">{formatMoney(subtotal)}</div>
          </div>
          <Link to="/cart" className="btn btn-accent sticky-btn">View order</Link>
        </div>
      )}
    </div>
  );
}
