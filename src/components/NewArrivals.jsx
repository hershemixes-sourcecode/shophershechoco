import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import ProductCarousel from './ProductCarousel';

const CAPSULE_PRIORITY = ['wireframes-chrome', 'prototypes-white', 'handoff-pink'];

export default function NewArrivals() {
  const { products, navigate } = useStore();
  const [activeTab, setActiveTab] = useState('NEW ARRIVALS');

  const arrivalItems = useMemo(() => {
    const newList = products.filter((p) => p.isNewArrival);
    const pool = newList.length > 0 ? newList : products;
    const sorted = [...pool].sort((a, b) => {
      const ia = CAPSULE_PRIORITY.indexOf(a.id);
      const ib = CAPSULE_PRIORITY.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });
    return sorted.slice(0, 3);
  }, [products]);

  const highlightedId =
    activeTab === "Bloggers' Choice"
      ? arrivalItems.find((p) => p.collection === "Bloggers' Choice")?.id ||
        arrivalItems[1]?.id
      : activeTab === 'Bestsellers'
        ? arrivalItems.find(
            (p) => p.collection === 'Bestsellers' || p.badgeTag === 'BESTSELLER'
          )?.id || arrivalItems[2]?.id
        : null;

  return (
    <section id="arrivals" className="arrivals-section" aria-labelledby="arrivals-heading">
      <div className="arrivals-header">
        <button
          type="button"
          className={`arrivals-subtab ${activeTab === "Bloggers' Choice" ? 'is-selected' : ''}`}
          onClick={() =>
            setActiveTab((prev) =>
              prev === "Bloggers' Choice" ? 'NEW ARRIVALS' : "Bloggers' Choice"
            )
          }
        >
          Bloggers&apos; Choice
        </button>

        <h2 id="arrivals-heading" className="arrivals-title">
          <button
            type="button"
            className="arrivals-title-btn"
            onClick={() => {
              if (activeTab === 'NEW ARRIVALS') {
                navigate('/shop?new=1');
              } else {
                setActiveTab('NEW ARRIVALS');
              }
            }}
          >
            NEW ARRIVALS
          </button>
        </h2>

        <button
          type="button"
          className={`arrivals-subtab ${activeTab === 'Bestsellers' ? 'is-selected' : ''}`}
          onClick={() =>
            setActiveTab((prev) =>
              prev === 'Bestsellers' ? 'NEW ARRIVALS' : 'Bestsellers'
            )
          }
        >
          Bestsellers
        </button>
      </div>

      <ProductCarousel
        products={arrivalItems}
        highlightedId={highlightedId}
      />
    </section>
  );
}
