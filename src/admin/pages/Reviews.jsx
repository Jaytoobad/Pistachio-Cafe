import { useCallback, useEffect, useState } from 'react';
import { fetchReviews, setReviewApproved, deleteReview } from '../services/admin';
import { formatMoney } from '../../lib/format';
import { useToast } from '../../lib/context/ToastContext';
import PageLoader from '../../lib/components/PageLoader';
import ConfirmDialog from '../../lib/components/ConfirmDialog';

const STAR_PATH = 'm12 3.6 2.6 5.3 5.9.85-4.25 4.15 1 5.85L12 17l-5.25 2.75 1-5.85L3.5 9.75l5.9-.85z';

function RatingStars({ rating }) {
  const value = Math.max(0, Math.min(5, rating || 0));
  return (
    <span style={{ display: 'inline-flex', gap: 2, color: 'var(--color-ochre)' }} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill={n <= value ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={STAR_PATH} />
        </svg>
      ))}
    </span>
  );
}

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setReviews(await fetchReviews());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleSelect = (id) => {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAll = (checked) => {
    const ids = new Set(reviews.map((r) => r.id));
    setSelected(checked ? ids : new Set());
  };
  const isSelected = (id) => selected.has(id);

  const hasSelection = selected.size > 0;

  async function bulkApprove() {
    const ids = [...selected];
    if (ids.length === 0) return;
    try {
      await Promise.all(ids.map((id) => setReviewApproved(id, true)));
      showToast(`${ids.length} review${ids.length > 1 ? 's' : ''} approved`);
      setSelected(new Set()); load();
    } catch (err) { showToast(err?.message || 'Could not approve reviews.', 'error'); }
  }

  async function bulkUnapprove() {
    const ids = [...selected];
    if (ids.length === 0) return;
    try {
      await Promise.all(ids.map((id) => setReviewApproved(id, false)));
      showToast(`${ids.length} review${ids.length > 1 ? 's' : ''} unapproved`);
      setSelected(new Set()); load();
    } catch (err) { showToast(err?.message || 'Could not update reviews.', 'error'); }
  }

  async function bulkDelete() {
    const ids = [...selected];
    if (ids.length === 0 || !window.confirm(`Delete ${ids.length} selected reviews?`)) return;
    try {
      await Promise.all(ids.map((id) => deleteReview(id)));
      showToast(`${ids.length} review${ids.length > 1 ? 's' : ''} deleted`);
      setSelected(new Set()); load();
    } catch (err) { showToast(err?.message || 'Could not delete reviews.', 'error'); }
  }

  async function toggleApproved(r) {
    try {
      await setReviewApproved(r.id, !r.is_approved);
      setReviews(reviews.map((x) => x.id === r.id ? { ...x, is_approved: !x.is_approved } : x));
      showToast(r.is_approved ? 'Review unapproved' : 'Review approved');
    } catch (err) {
      showToast(err?.message || 'Could not update review.', 'error');
    }
  }

  function requestDelete(r) { setDeleteTarget(r); }
  async function doDelete() {
    if (!deleteTarget) return;
    try {
      await deleteReview(deleteTarget.id);
      showToast('Review deleted');
      setReviews(reviews.filter((x) => x.id !== deleteTarget.id));
    } catch (err) {
      showToast(err?.message || 'Could not delete review.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  }

  if (loading) return <PageLoader />;
  if (error) {
    return (
      <div className="page">
        <div className="page-header"><h1>Reviews</h1></div>
        <p className="empty-state">Could not load reviews. <button className="btn btn-outline" onClick={load}>Try again</button></p>
      </div>
    );
  }

  return (
    <div className="page reviews-page">
      <div className="page-header">
        <div>
          <h1>Reviews</h1>
          <p className="page-sub">Approve and manage customer reviews</p>
        </div>
      </div>

      {hasSelection && (
        <div className="bulk-bar">
          <span className="bulk-count">{selected.size} review{selected.size > 1 ? 's' : ''} selected</span>
          <div className="bulk-actions">
            <button className="btn btn-outline btn-sm" onClick={() => selectAll(false)}>Clear selection</button>
            <button className="btn btn-primary btn-sm" onClick={bulkApprove}>Approve selected</button>
            <button className="btn btn-outline btn-sm" onClick={bulkUnapprove}>Unapprove selected</button>
            <button className="btn btn-danger btn-sm" onClick={bulkDelete}>Delete selected</button>
          </div>
        </div>
      )}

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: 20 }}>
        <input type="checkbox" checked={selected.size === reviews.length && reviews.length > 0} onChange={(e) => selectAll(e.target.checked)} />
        <span style={{ marginLeft: 6 }}>{selected.size === reviews.length && reviews.length > 0 ? 'Select none' : 'Select all visible'}</span>
      </label>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete review?"
        message={deleteTarget ? `Delete the review for \u201c${deleteTarget.name || 'an item'}\u201d?` : 'Delete review?'}
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={doDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Customer</th><th>Product</th><th>Rating</th><th>Quote</th><th>Approved</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r.id} className={isSelected(r.id) ? 'selected' : ''} onClick={(e) => { if (e.target.tagName !== 'BUTTON') toggleSelect(r.id); }}>
                <td style={{ display: 'flex', alignItems: 'center', gap: 6 }} data-label="Customer">
                  <input type="checkbox" checked={isSelected(r.id)} onChange={() => toggleSelect(r.id)} style={{ width: 18, height: 18 }} />
                  {r.name || r.email || '\u2014'}
                </td>
                <td className="cell-muted" data-label="Product">{r.dish_name || r.name || '\u2014'}</td>
                <td data-label="Rating"><RatingStars rating={r.rating} /></td>
                <td className="cell-muted" data-label="Quote" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.quote || ''}</td>
                <td data-label="Approved">
                  <button className={`btn btn-sm ${r.is_approved ? 'btn-outline' : 'btn-primary'}`} onClick={() => toggleApproved(r)}>
                    {r.is_approved ? 'Approved' : 'Approve'}
                  </button>
                </td>
                <td className="table-actions" data-label="Actions">
                  <button className="btn btn-sm btn-outline" onClick={() => requestDelete(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {reviews.length === 0 && (
              <tr><td colSpan={6}><div className="empty-warm" style={{ margin: 0, padding: 30, border: 0, background: 'none' }}>
                <div className="empty-icon" style={{ width: 40, height: 40, fontSize: 24 }}>&#10022;</div>
                <h3 style={{ fontSize: '0.95rem' }}>No reviews yet</h3>
                <p style={{ fontSize: '0.85rem', margin: 0 }}>When a customer leaves a review, it will appear here for you to approve.</p>
              </div></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
