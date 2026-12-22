import React from 'react';

/**
 * Renders the rose-chrome "HERSHE" brand logo.
 */
export default function HushWordmark({
  className = '',
  ariaLabel = 'Hershe'
}) {
  return (
    <img
      src="/images/hershe-chrome-logo.png"
      alt={ariaLabel}
      className={className}
      width="960"
      height="476"
    />
  );
}
