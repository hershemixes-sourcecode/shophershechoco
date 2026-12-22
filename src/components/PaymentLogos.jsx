import React from 'react';

export function HsbcLogo({ className = 'provider-logo-svg', showWordmark = false }) {
  return (
    <span className={`provider-logo-wrap ${className}`}>
      <svg
        viewBox="0 0 64 36"
        className="provider-mark-hsbc"
        role="img"
        aria-label="HSBC logo"
      >
        <polygon points="18,4 46,4 32,18" fill="#DB0011" />
        <polygon points="18,32 46,32 32,18" fill="#DB0011" />
        <polygon points="18,4 4,18 18,32" fill="#DB0011" />
        <polygon points="46,4 60,18 46,32" fill="#DB0011" />
        <rect x="18" y="4" width="28" height="28" fill="none" />
      </svg>
      {showWordmark && <span className="provider-wordmark-hsbc">HSBC</span>}
    </span>
  );
}

export function AlipayLogo({ className = 'provider-logo-svg', showWordmark = false }) {
  return (
    <span className={`provider-logo-wrap ${className}`}>
      <svg
        viewBox="0 0 40 40"
        className="provider-mark-alipay"
        role="img"
        aria-label="Alipay logo"
      >
        <rect x="2" y="2" width="36" height="36" rx="8" fill="#1677FF" />
        <path
          d="M11 13.5h18M20 9.5v4M13.2 18.2h13.6M20 18.2c-1 5.4-4.1 9.6-9.2 11.4M16.2 21.8c3.6 2.8 7.9 4.8 14.3 6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && <span className="provider-wordmark-alipay">Alipay</span>}
    </span>
  );
}

export function MastercardLogo({ className = 'provider-logo-svg', showWordmark = false }) {
  return (
    <span className={`provider-logo-wrap ${className}`}>
      <svg
        viewBox="0 0 48 30"
        className="provider-mark-mc"
        role="img"
        aria-label="Mastercard logo"
      >
        <circle cx="17" cy="15" r="11" fill="#EB001B" />
        <circle cx="31" cy="15" r="11" fill="#F79E1B" />
        <path
          d="M24 6.2a11 11 0 0 1 0 17.6 11 11 0 0 1 0-17.6Z"
          fill="#FF5F00"
        />
      </svg>
      {showWordmark && <span className="provider-wordmark-mc">mastercard</span>}
    </span>
  );
}

export function UnionPayLogo({ className = 'provider-logo-svg' }) {
  return (
    <span className={`provider-logo-wrap ${className}`}>
      <svg
        viewBox="0 0 56 36"
        className="provider-mark-unionpay"
        role="img"
        aria-label="UnionPay logo"
      >
        <polygon points="10,4 26,4 20,32 4,32" fill="#E21836" />
        <polygon points="24,4 40,4 34,32 18,32" fill="#00447C" />
        <polygon points="38,4 52,4 46,32 32,32" fill="#007B84" />
        <text
          x="28"
          y="21"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="7.2"
          fontWeight="700"
          fontFamily="Arial, sans-serif"
          letterSpacing="0.2"
        >
          UnionPay
        </text>
      </svg>
    </span>
  );
}

export function PaymentProviderLogo({ methodKey, showWordmark = false }) {
  if (methodKey === 'fps_qr') {
    return <HsbcLogo showWordmark={showWordmark} />;
  }
  if (methodKey === 'alipay_fps') {
    return <AlipayLogo showWordmark={showWordmark} />;
  }
  if (methodKey === 'mastercard') {
    return <MastercardLogo showWordmark={showWordmark} />;
  }
  if (methodKey === 'unionpay') {
    return <UnionPayLogo />;
  }
  return (
    <span className="provider-logo-wrap">
      <svg
        viewBox="0 0 36 28"
        className="provider-mark-cod"
        role="img"
        aria-label="Hong Kong Cash on Delivery"
      >
        <rect x="2" y="4" width="32" height="20" rx="4" fill="#F4EDE5" stroke="#442E2A" strokeWidth="1.6" />
        <circle cx="18" cy="14" r="4.2" fill="none" stroke="#442E2A" strokeWidth="1.6" />
      </svg>
    </span>
  );
}
