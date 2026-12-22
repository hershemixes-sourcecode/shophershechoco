import React from 'react';
import { formatCurrency } from '../context/StoreContext';

export default function ShippingBenefitsBar({
  freeShippingMilestone = 3,
  discountMilestone = 10,
  hkShippingRate = 25,
  compact = false
}) {
  return (
    <div
      className={`shipping-benefits-strip ${compact ? 'is-compact' : ''}`}
      role="region"
      aria-label="Shipping and payment highlights"
    >
      <div className="benefit-cell">
        <span className="benefit-icon-box" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 5.5h9v8h-9zM11.5 8h3.2l2.3 2.7v2.8h-5.5" strokeLinejoin="round" />
            <circle cx="5.5" cy="14.5" r="1.3" />
            <circle cx="14.2" cy="14.5" r="1.3" />
          </svg>
        </span>
        <div className="benefit-copy">
          <strong>Free Shipping</strong>
          <span>
            {compact
              ? `At ${freeShippingMilestone} orders`
              : `Unlocks at ${freeShippingMilestone} completed orders (${formatCurrency(hkShippingRate)} HK standard)`}
          </span>
        </div>
      </div>

      <div className="benefit-cell">
        <span className="benefit-icon-box" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4.5 6.5h11l-1 8.5h-9l-1-8.5Z" strokeLinejoin="round" />
            <path d="M7.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5" strokeLinecap="round" />
          </svg>
        </span>
        <div className="benefit-copy">
          <strong>Easy Shopping</strong>
          <span>
            {compact
              ? 'HK care & tracking'
              : `Hong Kong concierge support, live tracking, and ${discountMilestone}-order rewards`}
          </span>
        </div>
      </div>

      <div className="benefit-cell">
        <span className="benefit-icon-box" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path
              d="M10 2.5 4.2 5v4.6c0 3.7 2.4 6.6 5.8 7.9 3.4-1.3 5.8-4.2 5.8-7.9V5L10 2.5Z"
              strokeLinejoin="round"
            />
            <path d="M7.5 10.2 9.3 12l3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="benefit-copy">
          <strong>Secure Payment</strong>
          <span>
            {compact
              ? 'Protected HKD pay'
              : 'Verified HKD processing across HSBC QR, Alipay, Mastercard & UnionPay'}
          </span>
        </div>
      </div>
    </div>
  );
}
