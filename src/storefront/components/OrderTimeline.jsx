import React from 'react';
import { formatAccra } from '../../lib/format';

// The steps a customer sees depend on how the order is fulfilled, so a pickup
// order is never shown "Out for delivery". Everything here comes from the
// order's own status and status history; nothing is estimated.
const DELIVERY_STEPS = [
  ['received', 'Order received'],
  ['confirmed', 'Confirmed'],
  ['preparing', 'Being prepared'],
  ['ready', 'Ready'],
  ['out_for_delivery', 'On the way'],
  ['delivered', 'Delivered'],
];
const PICKUP_STEPS = [
  ['received', 'Order received'],
  ['confirmed', 'Confirmed'],
  ['preparing', 'Being prepared'],
  ['ready', 'Ready for pickup'],
  ['completed', 'Collected'],
];

export default function OrderTimeline({ status, fulfilment, history = [] }) {
  if (status === 'cancelled') {
    return <p className="otl-cancelled" role="status">This order was cancelled.</p>;
  }

  const steps = fulfilment === 'delivery' ? DELIVERY_STEPS : PICKUP_STEPS;
  // "completed" closes a delivery order too, so treat it as the last step.
  const effective = status === 'completed' && fulfilment === 'delivery' ? 'delivered' : status;
  const currentIndex = Math.max(0, steps.findIndex(([key]) => key === effective));
  const finished = steps[currentIndex] && currentIndex === steps.length - 1;

  const timeFor = (key) => {
    const hit = history.find((entry) => entry.status === key && entry.at);
    return hit ? formatAccra(hit.at, { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' }) : null;
  };

  return (
    <ol className="otl" aria-label="Order progress">
      {steps.map(([key, label], index) => {
        const done = index < currentIndex || (finished && index === currentIndex);
        const current = index === currentIndex && !finished;
        const time = timeFor(key);
        return (
          <li key={key} className={`otl-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`} aria-current={current ? 'step' : undefined}>
            <span className="otl-dot" aria-hidden="true">{done ? '\u2713' : index + 1}</span>
            <div>
              <p className="otl-label">{label}</p>
              {time && <p className="otl-time">{time}</p>}
              {current && <p className="otl-hint">Current status</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
