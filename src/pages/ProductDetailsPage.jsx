import React, { useMemo } from 'react';
import { isGymWearProduct, useStore } from '../context/StoreContext';
import ProductShowcaseSection from '../components/ProductShowcaseSection';
import GymWearChromeBar from '../components/GymWearChromeBar';

export default function ProductDetailsPage({ slug }) {
  const { products, categories, navigate, loadingStore } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const productIsGym = isGymWearProduct(product);
    const others = products.filter(
      (p) => p.id !== product.id && isGymWearProduct(p) === productIsGym
    );
    others.sort((a, b) => {
      const aSame = a.categoryKey === product.categoryKey ? 0 : 1;
      const bSame = b.categoryKey === product.categoryKey ? 0 : 1;
      return aSame - bSame;
    });
    return others.slice(0, 4);
  }, [products, product]);

  if (loadingStore && !product) {
    return (
      <div className="ecom-page pdp-page eds-shop-page">
        <div className="pdp-loading-shell">Loading piece details...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="ecom-page pdp-page eds-shop-page">
        <div className="catalog-empty-state pdp-not-found">
          <h1>Piece Not Found</h1>
          <p>
            The handbag or edition you are looking for may have been archived or
            moved.
          </p>
          <button
            type="button"
            className="ecom-primary-btn"
            onClick={() => navigate('/shop')}
          >
            Browse All Products
          </button>
        </div>
      </div>
    );
  }

  const isGym = isGymWearProduct(product);
  const categoryObj = categories.find((c) => c.key === product.categoryKey);

  return (
    <div className={`ecom-page pdp-page eds-shop-page ${isGym ? 'gw-pdp-mode' : ''}`}>
      {isGym && <GymWearChromeBar activeRoute="shop" />}
      <div className="eds-container">
        <nav className="ecom-breadcrumbs pdp-breadcrumbs" aria-label="Breadcrumb">
          {isGym ? (
            <>
              <a
                href="/others/gym-wear"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/others/gym-wear');
                }}
              >
                Gym Wear Editorial
              </a>
              <span aria-hidden="true">/</span>
              <a
                href="/others/gym-wear/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/others/gym-wear/shop');
                }}
              >
                Gym Wear Store
              </a>
            </>
          ) : (
            <>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
              >
                Shop
              </a>
              {categoryObj && (
                <>
                  <span aria-hidden="true">/</span>
                  <a
                    href={`/shop?category=${encodeURIComponent(categoryObj.key)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/shop?category=${encodeURIComponent(categoryObj.key)}`);
                    }}
                  >
                    {categoryObj.title}
                  </a>
                </>
              )}
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.fullName || product.name}</span>
        </nav>

        <ProductShowcaseSection
          product={product}
          relatedProducts={relatedProducts}
          onSelectProduct={(rel) => navigate(`/product/${rel.slug}`)}
          onViewAll={() => navigate(isGym ? '/others/gym-wear/shop' : '/shop')}
          viewAllLabel={isGym ? 'Gym Wear Store' : 'View All'}
        />
      </div>
    </div>
  );
}
