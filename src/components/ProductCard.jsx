import React from 'react';
import { useStore } from '../context/StoreContext';

export default function ProductCard({
  product,
  index,
  total,
  isHighlighted
}) {
  const { navigate } = useStore();
  const isNew = Boolean(product.isNewArrival || product.badgeTag === 'NEW');

  return (
    <article
      className={`product-slide ${isHighlighted ? 'is-highlighted' : ''}`}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
    >
      <a
        href={`/product/${product.slug}`}
        className="product-capsule"
        onClick={(e) => {
          e.preventDefault();
          navigate(`/product/${product.slug}`);
        }}
      >
        <span className="product-badge">
          {isNew ? 'NEW' : product.badge || 'Edition'}
        </span>
        <div className="product-image-wrap">
          <img
            src={product.image}
            alt={`${product.fullName || product.name} handbag`}
            className="product-image"
            loading="lazy"
            width="520"
            height="460"
          />
          <div className="product-ground-shadow" aria-hidden="true" />
        </div>
      </a>

      <div className="product-meta">
        <div className="product-titles">
          <h3 className="product-name">{product.name}</h3>
          <span className="product-subtitle">
            {product.price} · {product.collection || product.subtitle || '2026'}
          </span>
        </div>

        <a
          href={`/product/${product.slug}`}
          className="product-learn-btn"
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
        >
          View piece
        </a>
      </div>
    </article>
  );
}
