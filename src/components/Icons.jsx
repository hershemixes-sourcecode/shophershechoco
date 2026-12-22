import React from 'react';

export function CloseIcon({ className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
    </svg>
  );
}

export function HeartIcon({ filled = false, className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 17.2s-6.6-4.1-6.6-8.9A3.9 3.9 0 0 1 10 5.6a3.9 3.9 0 0 1 6.6 2.7c0 4.8-6.6 8.9-6.6 8.9Z" />
    </svg>
  );
}

export function CheckIcon({ className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.8 9.4l3.4 3.4 7-7.2" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 9H4M8.5 4.5L4 9l4.5 4.5" />
    </svg>
  );
}

export function ArrowRightIcon({ className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 9H14M9.5 4.5L14 9l-4.5 4.5" />
    </svg>
  );
}

export function AlertIcon({ className = 'ui-icon-svg' }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="7" />
      <path d="M9 5.5v4.2M9 12.6h.01" />
    </svg>
  );
}
