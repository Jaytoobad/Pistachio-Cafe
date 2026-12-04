import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatMoney } from '../../lib/format';

const HIDDEN_ON = ['/menu', '/cart', '/checkout', '/track'];

// A thumb-reach order bar that sits at the bottom of the screen on phones.
// It starts the order when the cart is empty and opens the cart once it is not.
export default function MobileOrderBar({ onOpenCart }) {
  const { pathname } = useLocation();
  const { count, subtotal } = useCart();

  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  return (
    <div className="px-orderbar" role="region" aria-label="Quick order">
      {count > 0 ? (
        <button type="button" className="px-orderbar-btn" onClick={onOpenCart}>
          <span className="px-orderbar-count">{count}</span>
          <span>View your order</span>
          <span className="px-orderbar-total">{formatMoney(subtotal)}</span>
        </button>
      ) : (
        <Link to="/menu" className="px-orderbar-btn">
          <span>Start your order</span>
        </Link>
      )}
    </div>
  );
}
