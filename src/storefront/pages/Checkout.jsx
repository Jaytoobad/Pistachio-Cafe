import React, { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../../lib/context/ToastContext';
import useDocumentTitle from '../../lib/hooks/useDocumentTitle';
import { formatMoney } from '../../lib/format';
import { CONTACT, DELIVERY_ZONES, DEFAULT_DELIVERY_ZONE, getDeliveryZone } from '../config';

const PHONE_REGEX = /^(?:\+?233|0)?[1-9][0-9]{7,9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Checkout() {
  useDocumentTitle('Checkout | Pistachio Caf\u00e9');
  const { items, subtotal } = useCart();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullname: '', phone: '', email: '', fulfilment: 'pickup',
    address: '', landmark: '', notes: '', zone: DEFAULT_DELIVERY_ZONE.id,
  });
  const [errors, setErrors] = useState({});

  const zone = getDeliveryZone(form.zone);
  const deliveryFee = form.fulfilment === 'delivery' ? zone.fee : 0;
  const total = subtotal + deliveryFee;

  const validate = useCallback(() => {
    const e = {};
    if (!form.fullname.trim()) e.fullname = 'Full name is required.';
    if (!form.phone.trim()) e.phone = 'Phone number is required.';
    else if (!PHONE_REGEX.test(form.phone.replace(/\s/g, ''))) e.phone = 'Enter a valid phone number.';
    if (!form.email.trim()) e.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.fulfilment === 'delivery' && !form.address.trim()) e.address = 'Delivery address is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  return (
    <div className="container min-h-dvh py-6 checkout-page">
      <div className={items.length > 0 ? 'checkout-body has-sticky-bar' : 'checkout-body'}>
        <section className="page-hero">
          <div className="container">
            <p className="page-hero-eyebrow">Last step</p>
            <h1 className="page-hero-title">Checkout</h1>
            <p className="page-hero-desc">Online ordering isn't live yet. Review your order below, then pay at the counter or contact us directly.</p>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div data-checkout-form-wrap>
              {items.length === 0 ? (
                <p>Your cart is empty. <Link to="/menu">Browse the menu</Link> to add something delicious first.</p>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); if (validate()) showToast('Thanks \u2014 we\u2019ll take your order at the counter.'); }}>
                  <div className="checkout-section">
                    <h3 className="text-charcoal font-serif">Your details</h3>
                    <div className="form-grid-2">
                      <div className="form-row">
                        <label htmlFor="fullname" className="block text-xs text-muted uppercase tracking-wider mb-1">Full name</label>
                        <input type="text" id="fullname" name="fullname" required value={form.fullname} onChange={(e) => setForm((f) => ({ ...f, fullname: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                        {errors.fullname && <span className="block text-xs" style={{ color: '#A8434B', marginTop: '4px' }}>{errors.fullname}</span>}
                      </div>
                      <div className="form-row">
                        <label htmlFor="phone" className="block text-xs text-muted uppercase tracking-wider mb-1">Phone number</label>
                        <input type="tel" id="phone" name="phone" required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                        {errors.phone && <span className="block text-xs" style={{ color: '#A8434B', marginTop: '4px' }}>{errors.phone}</span>}
                      </div>
                    </div>
                    <div className="form-row">
                      <label htmlFor="email" className="block text-xs text-muted uppercase tracking-wider mb-1">Email address</label>
                      <input type="email" id="email" name="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                      {errors.email && <span className="block text-xs" style={{ color: '#A8434B', marginTop: '4px' }}>{errors.email}</span>}
                    </div>
                  </div>

                  <div className="checkout-section">
                    <h3 className="text-charcoal font-serif">Pickup or delivery?</h3>
                    <div className="fulfil-toggle" style={{ gap: '0.5rem' }}>
                      <button
                        type="button"
                        data-fulfil="pickup"
                        aria-pressed={form.fulfilment === 'pickup'}
                        className={form.fulfilment === 'pickup' ? 'btn-cafe btn-cafe-primary' : 'btn-cafe btn-cafe-outline btn-cafe-sm'}
                        onClick={() => { setForm((f) => ({ ...f, fulfilment: 'pickup' })); }}
                      >
                        Pickup in store
                      </button>
                      <button
                        type="button"
                        data-fulfil="delivery"
                        aria-pressed={form.fulfilment === 'delivery'}
                        className={form.fulfilment === 'delivery' ? 'btn-cafe btn-cafe-primary' : 'btn-cafe btn-cafe-outline btn-cafe-sm'}
                        onClick={() => { setForm((f) => ({ ...f, fulfilment: 'delivery' })); }}
                      >
                        Delivery
                      </button>
                    </div>
                    {form.fulfilment === 'delivery' && (
                      <>
                        <div className="form-row">
                          <label htmlFor="address" className="block text-xs text-muted uppercase tracking-wider mb-1">Delivery address</label>
                          <textarea id="address" name="address" rows="2" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                          {errors.address && <span className="block text-xs" style={{ color: '#A8434B', marginTop: '4px' }}>{errors.address}</span>}
                        </div>
                        <div className="form-row">
                          <label htmlFor="landmark" className="block text-xs text-muted uppercase tracking-wider mb-1">Landmark (optional)</label>
                          <input type="text" id="landmark" name="landmark" placeholder="e.g. near the Shell station" value={form.landmark} onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                        </div>
                        <div className="form-row">
                          <label htmlFor="zone" className="block text-xs text-muted uppercase tracking-wider mb-1">Delivery zone</label>
                          <select
                            id="zone"
                            name="zone"
                            value={form.zone}
                            onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
                            className="w-full"
                            style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }}
                          >
                            {DELIVERY_ZONES.map((z) => (
                              <option key={z.id} value={z.id}>{z.name} &mdash; {formatMoney(z.fee)}</option>
                            ))}
                          </select>
                          <span className="block text-xs text-muted" style={{ marginTop: '4px' }}>
                            The delivery fee comes from the zone you pick.
                          </span>
                        </div>
                      </>
                    )}
                    <div className="form-row">
                      <label htmlFor="notes" className="block text-xs text-muted uppercase tracking-wider mb-1">Order notes (optional)</label>
                      <textarea id="notes" name="notes" rows="2" placeholder="Allergies, extra napkins, anything we should know" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="w-full" style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff', fontSize: '0.875rem' }} />
                    </div>
                  </div>

                  <div className="checkout-section">
                    <h3 className="text-charcoal font-serif">Payment</h3>
                    <p className="text-muted text-sm">Online ordering isn't live yet. Pay at the counter or reach us directly:</p>
                    <div className="contact-options" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
                      <a href={`tel:${CONTACT.phone}`} className="contact-link">Call {CONTACT.phone}</a>
                      <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer" className="contact-link">Message us on WhatsApp</a>
                    </div>
                    <p className="text-muted text-sm" style={{ marginTop: 'var(--space-4)' }}>Your cart and the menu keep working \u2014 we'll take your order when you arrive.</p>
                  </div>
                </form>
              )}
            </div>

            <aside className="order-summary-wrap" style={{ marginTop: '1.5rem' }}>
              <div className="summary-card" data-checkout-summary-wrap>
                <h3 className="text-charcoal font-serif">Order summary</h3>
                <div data-checkout-summary>
                  {items.length === 0 ? (
                    <p>Your cart is empty. <Link to="/menu">Browse the menu</Link> to add something delicious first.</p>
                  ) : (
                    <>
                      {items.map((item) => (
                        <div key={item.dish_id} className="order-line">
                          <span className="text-muted">{item.qty} &times; {item.name}</span>
                          <span className="text-charcoal">{formatMoney(item.price * item.qty)}</span>
                        </div>
                      ))}
                      <div className="order-line order-line-total" style={{ fontWeight: 700, borderTop: '1px solid #E1D7BD', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                        <span className="text-charcoal">Total due</span>
                        <span data-checkout-total className="text-charcoal">{formatMoney(total)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </div>
  );
}
