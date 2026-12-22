import React, { useEffect, useState } from 'react';
import { isGymWearProduct, useStore } from './context/StoreContext';
import Header from './components/Header';
import AnimatedButterflyFavicon from './components/AnimatedButterflyFavicon';
import HeroSection from './components/HeroSection';
import LuxuryBrandIntro, { shouldPlayIntro } from './components/LuxuryBrandIntro';
import OrderClosingCta from './components/OrderClosingCta';
import VisionArcSection from './components/VisionArcSection';
import ClientTestimonialsSection from './components/ClientTestimonialsSection';
import ModelTestimonialsSection from './components/ModelTestimonialsSection';
import HersheEditBanner from './components/HersheEditBanner';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import SearchDialog from './components/SearchDialog';
import DetailDialog from './components/DetailDialog';
import ShopPage from './pages/ShopPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import TrackOrderPage from './pages/TrackOrderPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import AdminPage from './pages/AdminPage';
import GymWearPage from './pages/GymWearPage';
import GymWearShopPage from './pages/GymWearShopPage';

export default function App() {
  const { pathname, products, storeInfo, toast, navigate } = useStore();
  const isHomeRoute = pathname === '/' || pathname === '';
  const viewingGymProduct =
    pathname.startsWith('/product/') &&
    (() => {
      const slug = decodeURIComponent(
        pathname.replace('/product/', '').replace(/\/+$/, '')
      );
      const found = products.find((p) => p.slug === slug || p.id === slug);
      return isGymWearProduct(found);
    })();
  const isGymWearMode =
    pathname === '/gym-wear' ||
    pathname === '/others/gym-wear' ||
    pathname === '/others/gym-wear/shop' ||
    viewingGymProduct;
  // Intro plays only on the first Home visit of a browser session
  const [introMounted, setIntroMounted] = useState(
    () => isHomeRoute && shouldPlayIntro()
  );
  const [introRevealed, setIntroRevealed] = useState(
    () => !(isHomeRoute && shouldPlayIntro())
  );

  // If user navigates back to Home inside SPA after starting elsewhere, ensure hero is ready
  useEffect(() => {
    if (!isHomeRoute && !introRevealed) {
      setIntroRevealed(true);
    }
  }, [isHomeRoute, introRevealed]);

  // Dynamic per-page document title for SEO & tab clarity
  useEffect(() => {
    const brand = storeInfo.storeName || 'Thrifts & Fits by Hershe';
    if (pathname === '/') {
      document.title = `${brand} | Soft Luxury & Sculptural Handbags`;
    } else if (pathname === '/shop') {
      document.title = `Shop All Collections | ${brand}`;
    } else if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.replace('/product/', ''));
      const found = products.find((p) => p.slug === slug || p.id === slug);
      document.title = found
        ? `${found.fullName || found.name} | ${brand}`
        : `Product Details | ${brand}`;
    } else if (pathname === '/checkout') {
      document.title = `Secure Checkout | ${brand}`;
    } else if (pathname.startsWith('/order-confirmation/')) {
      document.title = `Order Confirmation | ${brand}`;
    } else if (pathname === '/track-order') {
      document.title = `Track Your Order | ${brand}`;
    } else if (pathname === '/others/gym-wear' || pathname === '/gym-wear') {
      document.title = `Others (Gym Wear) | ${brand}`;
    } else if (pathname === '/others/gym-wear/shop') {
      document.title = `Gym Wear Exclusive Store | ${brand}`;
    } else if (pathname === '/about') {
      document.title = `About Us | ${brand}`;
    } else if (pathname === '/contact') {
      document.title = `Contact & Concierge | ${brand}`;
    } else if (pathname === '/admin') {
      document.title = `Store Admin | ${brand}`;
    }
  }, [pathname, products, storeInfo.storeName]);

  const renderRoute = () => {
    if (isHomeRoute) {
      return (
        <>
          <HeroSection introRevealed={introRevealed} />
          <OrderClosingCta />
          <VisionArcSection />
          <ClientTestimonialsSection />
          <ModelTestimonialsSection />
          <HersheEditBanner />
        </>
      );
    }
    if (pathname === '/shop') {
      return <ShopPage />;
    }
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(
        pathname.replace('/product/', '').replace(/\/+$/, '')
      );
      return <ProductDetailsPage slug={slug} />;
    }
    if (pathname === '/checkout') {
      return <CheckoutPage />;
    }
    if (pathname.startsWith('/order-confirmation/')) {
      const ref = decodeURIComponent(
        pathname.replace('/order-confirmation/', '').replace(/\/+$/, '')
      );
      return <OrderConfirmationPage referenceNumber={ref} />;
    }
    if (pathname === '/track-order') {
      return <TrackOrderPage />;
    }
    if (pathname === '/others/gym-wear' || pathname === '/gym-wear') {
      return <GymWearPage />;
    }
    if (pathname === '/others/gym-wear/shop') {
      return <GymWearShopPage />;
    }
    if (pathname === '/about') {
      return <AboutPage />;
    }
    if (pathname === '/contact') {
      return <ContactPage />;
    }
    if (pathname === '/admin') {
      return <AdminPage />;
    }

    return (
      <div className="ecom-page">
        <div className="catalog-empty-state">
          <h1>Page Not Found</h1>
          <p>The page you requested could not be found.</p>
          <button
            type="button"
            className="ecom-primary-btn"
            onClick={() => navigate('/')}
          >
            Return Home
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="page-shell">
      <AnimatedButterflyFavicon />

      {introMounted && (
        <LuxuryBrandIntro
          onRevealStart={() => setIntroRevealed(true)}
          onComplete={() => {
            setIntroRevealed(true);
            setIntroMounted(false);
          }}
        />
      )}

      {!isGymWearMode && <Header />}

      <main id="main-content">{renderRoute()}</main>

      {!isGymWearMode && <Footer />}

      <CartDrawer />
      <SearchDialog />
      <DetailDialog />

      {toast && (
        <div
          key={toast.id}
          className={`global-toast-pill is-${toast.type || 'success'}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
