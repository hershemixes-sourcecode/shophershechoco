import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  NO_RETURN_POLICY_COPY,
  OFFICIAL_INSTAGRAM_URL,
  formatCurrency,
  useStore
} from '../context/StoreContext';
import { attachFormValidationSync } from '../utils/formValidation';
import { PaymentProviderLogo } from '../components/PaymentLogos';
import ShippingBenefitsBar from '../components/ShippingBenefitsBar';
import { InstagramIcon } from '../components/SocialIcons';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatCardGroups(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function passesLuhnCheck(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (doubleNext) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

function formatExpiryInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

async function compressProofImageFile(file) {
  if (!file || !/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
    throw new Error('Please choose a PNG, JPG, or WebP screenshot image.');
  }
  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid screenshot image file.'));
    el.src = rawDataUrl;
  });
  const maxDim = 1280;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const compressed = canvas.toDataURL('image/jpeg', 0.84);
  if (compressed.length > 3.5 * 1024 * 1024) {
    return canvas.toDataURL('image/jpeg', 0.68);
  }
  return compressed;
}

function getPaymentStepGuide(method, totalFormatted) {
  if (!method) return [];
  switch (method.key) {
    case 'fps_qr':
      return [
        `Open your HSBC or Hong Kong FPS banking app and scan the QR code (or copy ${method.accountNumber || '+852 97664217'}).`,
        `Transfer the exact order total (${totalFormatted}) to ${method.accountName || 'Thrifts & Fits by Hershe'}.`,
        'Upload a clear screenshot of your completed transfer receipt below, then tap Place Order.'
      ];
    case 'alipay_fps':
      return [
        'Open AlipayHK / Alipay and choose Transfer or FPS.',
        `Send the exact order total (${totalFormatted}) to ${method.accountNumber || '+852 97664217'}.`,
        'Upload a clear screenshot of your Alipay confirmation receipt below, then tap Place Order.'
      ];
    case 'mastercard':
      if (method.gatewayReady) {
        return [
          'Review your billing details and enter your Mastercard information below.',
          'Tap Place Order to complete 3D Secure verification on our encrypted HKD gateway.',
          'Your order status updates to Paid automatically once authorized.'
        ];
      }
      return [
        'Enter your Mastercard details below to validate your card cleanly (card numbers & CVV are never stored).',
        `Submit your order (${totalFormatted}) and upload your receipt if paying via our concierge link, or receive a verified HKD link by WhatsApp/email.`,
        'Track real-time verification anytime using your Order Reference Number.'
      ];
    case 'unionpay':
      if (method.gatewayReady) {
        return [
          `Confirm your HKD order total (${totalFormatted}) and contact details above.`,
          'Tap Place Order to continue to our encrypted HKD UnionPay checkout session.',
          'Return to Order Confirmation for instant payment verification.'
        ];
      }
      return [
        `Review your HKD total (${totalFormatted}) and contact email/WhatsApp above.`,
        'Upload a confirmation screenshot below if you have already paid via our concierge link, or tap Place Order to request your verified HKD UnionPay link.',
        'Track verification and shipping progress anytime on Track Order.'
      ];
    case 'cod':
      return [
        'Confirm your Hong Kong delivery street and district above (COD is available in HK only).',
        'Tap Place Order — no advance bank transfer or screenshot is required.',
        `Prepare exact cash in HKD (${totalFormatted}) for the courier upon delivery.`
      ];
    default:
      return [];
  }
}

function isValidExpiryFuture(expiryStr) {
  const match = /^(\d{2})\/(\d{2})$/.exec(String(expiryStr || '').trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return year > curYear || (year === curYear && month >= curMonth);
}

export default function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    storeInfo,
    rewardConfig,
    shippingConfig,
    supportedCountries,
    paymentMethods: storePaymentMethods,
    clearCart,
    refreshStore,
    igFollowUnlocked,
    claimIgFollowDiscount,
    navigate,
    showToast
  } = useStore();

  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    countryCode: '',
    addressStreet: '',
    addressCity: '',
    addressProvince: '',
    addressPostal: '',
    orderNotes: '',
    paymentMethod: '',
    paymentReference: '',
    paymentProofImage: '',
    paymentProofName: '',
    addressSource: 'manual'
  });

  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofError, setProofError] = useState('');

  // In-memory only Mastercard inputs (never stored in SQLite or transmitted to /api/orders)
  const [cardDraft, setCardDraft] = useState({
    holderName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    sameAsShipping: true,
    billingAddress: ''
  });
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [cardErrors, setCardErrors] = useState({});

  // Required No Refund & No Return acknowledgment
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyError, setPolicyError] = useState('');

  // Smart address autocomplete state
  const [addrQuery, setAddrQuery] = useState('');
  const [addrSuggestions, setAddrSuggestions] = useState([]);
  const [addrSearching, setAddrSearching] = useState(false);

  // Check My Location geolocation state
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [pendingLocationSuggestion, setPendingLocationSuggestion] = useState(null);
  const [locationNotice, setLocationNotice] = useState('');
  const [paymentSwitchNotice, setPaymentSwitchNotice] = useState('');

  // Server-authoritative live quote state
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef(null);
  const idempotencyRef = useRef(makeIdempotencyKey());
  const quoteSeqRef = useRef(0);
  const baseId = useId();

  useEffect(() => {
    return attachFormValidationSync(formRef.current);
  }, []);

  // Debounced smart address search
  useEffect(() => {
    const q = addrQuery.trim();
    if (q.length < 3) {
      setAddrSuggestions([]);
      setAddrSearching(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setAddrSearching(true);
      try {
        const res = await fetch(`/api/address/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal
        });
        const data = await res.json();
        if (!cancelled && res.ok) {
          setAddrSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch (err) {
        if (err.name !== 'AbortError' && !cancelled) {
          setAddrSuggestions([]);
        }
      } finally {
        if (!cancelled) setAddrSearching(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [addrQuery]);

  // Real-time race-free server calculation on every cart, identity, or destination change
  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      setQuoteLoading(false);
      return undefined;
    }

    const reqSeq = ++quoteSeqRef.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError('');
      try {
        const res = await fetch('/api/checkout/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            customerEmail: formData.customerEmail.trim(),
            customerPhone: formData.customerPhone.trim(),
            countryCode: formData.countryCode,
            igFollowClaimed: Boolean(igFollowUnlocked),
            items: cart.map((item) => ({
              productId: item.productId,
              variationId: item.variationId,
              quantity: item.quantity
            }))
          })
        });
        const data = await res.json();
        if (quoteSeqRef.current === reqSeq) {
          if (!res.ok) throw new Error(data.error || 'Could not calculate checkout quote.');
          setQuote(data);
        }
      } catch (err) {
        if (err.name !== 'AbortError' && quoteSeqRef.current === reqSeq) {
          setQuoteError(err.message || 'Unable to verify live checkout rewards right now.');
        }
      } finally {
        if (quoteSeqRef.current === reqSeq) {
          setQuoteLoading(false);
        }
      }
    }, 140);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      if (quoteSeqRef.current === reqSeq) {
        setQuoteLoading(false);
      }
    };
  }, [
    cart,
    formData.customerEmail,
    formData.customerPhone,
    formData.countryCode,
    igFollowUnlocked
  ]);

  // Permitted payment methods filtered by destination country
  const availablePaymentMethods = useMemo(() => {
    if (Array.isArray(quote?.availablePaymentMethods)) {
      return quote.availablePaymentMethods;
    }
    return storePaymentMethods.filter(
      (m) => m.key !== 'cod' || formData.countryCode === 'HK'
    );
  }, [quote, storePaymentMethods, formData.countryCode]);

  // Keep payment method aligned cleanly with destination eligibility without resetting form data
  useEffect(() => {
    if (availablePaymentMethods.length === 0) return;
    const stillValid = availablePaymentMethods.some(
      (m) => m.key === formData.paymentMethod
    );
    if (stillValid) return;
    if (formData.paymentMethod === 'cod' && formData.countryCode !== 'HK') {
      setPaymentSwitchNotice(
        'Cash on Delivery is only available for verified Hong Kong delivery addresses. Your payment method has been updated.'
      );
    }
    setFormData((prev) => ({
      ...prev,
      paymentMethod: availablePaymentMethods[0].key
    }));
  }, [availablePaymentMethods, formData.paymentMethod, formData.countryCode]);

  const selectedMethodObj = useMemo(
    () =>
      availablePaymentMethods.find((m) => m.key === formData.paymentMethod) ||
      availablePaymentMethods[0] ||
      null,
    [availablePaymentMethods, formData.paymentMethod]
  );

  // Derived breakdown values in HKD
  const rewardsInfo = quote?.rewards || {
    identified: Boolean(formData.customerEmail.trim() || formData.customerPhone.trim()),
    qualifyingCount: 0,
    freeShippingUnlocked: false,
    loyaltyDiscountUnlocked: false,
    statusLabel: 'Regular Shipping',
    nextHintLabel: `${rewardConfig?.freeShippingMilestone || 3} completed orders unlock Free Shipping`,
    discountConfig: rewardConfig
  };

  const discountAmount = quote
    ? Number(quote.discountAmount ?? 0)
    : igFollowUnlocked
      ? Math.round(cartSubtotal * 0.1 * 100) / 100
      : 0;
  const shippingAvailable = formData.countryCode
    ? quote
      ? Boolean(quote.shippingAvailable)
      : true
    : false;

  const computedShipping = useMemo(() => {
    if (!formData.countryCode) return null;
    if (quote) return Number(quote.shippingFee ?? 0);
    if (rewardsInfo.freeShippingUnlocked) return 0;
    const z =
      formData.countryCode === 'HK'
        ? 'HK'
        : formData.countryCode === 'PH'
          ? 'PH'
          : 'INTL';
    return Number(shippingConfig?.[z]?.rate ?? 25);
  }, [formData.countryCode, quote, rewardsInfo.freeShippingUnlocked, shippingConfig]);

  const finalTotal = quote
    ? Number(quote.total)
    : Math.max(0, cartSubtotal - discountAmount + (computedShipping || 0));

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSubmitError('');
    if (field === 'paymentMethod') {
      setPaymentSwitchNotice('');
      setCardErrors({});
    }
  };

  const applySuggestedAddress = (suggestion, sourceTag) => {
    setFormData((prev) => ({
      ...prev,
      addressStreet: suggestion.street || prev.addressStreet,
      addressCity: suggestion.city || prev.addressCity,
      addressProvince: suggestion.province || prev.addressProvince,
      addressPostal: suggestion.postalCode || '',
      countryCode: suggestion.countryCode || prev.countryCode,
      addressSource: sourceTag || suggestion.source || 'autocomplete'
    }));
    setAddrSuggestions([]);
    setAddrQuery('');
    setPendingLocationSuggestion(null);
    setLocationNotice(
      `Destination verified: ${suggestion.countryName || suggestion.countryCode}. Review your address details below before placing your order.`
    );
    showToast(`Delivery country set to ${suggestion.countryName || suggestion.countryCode}.`);
  };

  // Explicit user-triggered Check My Location (Geolocation -> Reverse Geocoding)
  const handleCheckMyLocation = () => {
    setLocError('');
    setLocationNotice('');
    setPendingLocationSuggestion(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError('Location services are unavailable in this browser. Please enter your delivery address manually.');
      return;
    }

    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch('/api/address/reverse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude
            })
          });
          const data = await res.json();
          if (!res.ok || !data.address) {
            throw new Error(data.error || 'Could not resolve your coordinates to a street address.');
          }
          const resolved = data.address;
          const hasExistingAddress = Boolean(
            formData.addressStreet.trim() ||
              formData.addressCity.trim() ||
              formData.countryCode
          );
          if (hasExistingAddress) {
            setPendingLocationSuggestion(resolved);
          } else {
            applySuggestedAddress(resolved, 'geolocation');
          }
        } catch (err) {
          setLocError(
            err.message ||
              'Unable to detect your address automatically. Please enter your shipping details manually.'
          );
        } finally {
          setLocLoading(false);
        }
      },
      (geoErr) => {
        setLocLoading(false);
        if (geoErr?.code === 1) {
          setLocError(
            'Location access was denied. You can enter or search your delivery address manually below.'
          );
        } else {
          setLocError(
            'Location detection timed out or is unavailable. Please enter your shipping address manually.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleCopyAccount = (acc) => {
    navigator.clipboard?.writeText(acc);
    showToast(`Copied ${acc} to clipboard.`);
  };

  const validateMastercardFields = () => {
    const errs = {};
    if (cardDraft.holderName.trim().length < 2) {
      errs.holderName = 'Enter the cardholder name printed on your card.';
    }
    if (!passesLuhnCheck(cardDraft.cardNumber)) {
      errs.cardNumber = 'Enter a valid Mastercard number.';
    }
    if (!isValidExpiryFuture(cardDraft.expiry)) {
      errs.expiry = 'Enter a valid future expiration date (MM/YY).';
    }
    const cleanCvv = cardDraft.cvv.replace(/\D/g, '');
    if (cleanCvv.length < 3 || cleanCvv.length > 4) {
      errs.cvv = 'Enter a valid 3 or 4 digit security code.';
    }
    if (!cardDraft.sameAsShipping && cardDraft.billingAddress.trim().length < 5) {
      errs.billingAddress = 'Enter your complete billing address.';
    }
    setCardErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setPolicyError('');

    const form = formRef.current;
    if (form && !form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }

    if (!formData.countryCode) {
      setSubmitError('Please select or verify your delivery destination country.');
      return;
    }
    if (!shippingAvailable) {
      setSubmitError(quote?.shippingError || 'Shipping is unavailable for this destination.');
      return;
    }
    if (formData.paymentMethod === 'cod' && formData.countryCode !== 'HK') {
      setSubmitError(
        'Cash on Delivery is exclusively available for verified Hong Kong delivery addresses.'
      );
      return;
    }

    if (selectedMethodObj?.key === 'mastercard') {
      if (!validateMastercardFields()) {
        setSubmitError('Please review the highlighted Mastercard payment fields.');
        return;
      }
    }

    if (selectedMethodObj?.requiresReference && !formData.paymentProofImage) {
      setProofError(
        `Please upload a screenshot of your completed ${selectedMethodObj.label} payment.`
      );
      setSubmitError(
        `Please upload your proof of payment screenshot for ${selectedMethodObj.label} before placing your order.`
      );
      return;
    }

    if (!policyAccepted) {
      setPolicyError(
        'Please confirm that you have read and understood our No Refund and No Return Policy before proceeding.'
      );
      return;
    }

    if (submitting) return;
    setSubmitting(true);

    try {
      const cardDigits = cardDraft.cardNumber.replace(/\D/g, '');
      const safeRef =
        selectedMethodObj?.key === 'mastercard' && cardDigits.length >= 4
          ? `MC-${cardDigits.slice(-4)}`
          : formData.paymentReference.trim();

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idempotencyRef.current,
          customerName: formData.customerName.trim(),
          customerEmail: formData.customerEmail.trim(),
          customerPhone: formData.customerPhone.trim(),
          countryCode: formData.countryCode,
          addressStreet: formData.addressStreet.trim(),
          addressCity: formData.addressCity.trim(),
          addressProvince: formData.addressProvince.trim(),
          addressPostal: formData.addressPostal.trim(),
          addressSource: formData.addressSource,
          orderNotes: formData.orderNotes.trim(),
          paymentMethod: selectedMethodObj?.key || formData.paymentMethod,
          paymentReference: safeRef,
          paymentProofImage: formData.paymentProofImage || '',
          policyAccepted: true,
          igFollowClaimed: Boolean(igFollowUnlocked),
          items: cart.map((item) => ({
            productId: item.productId,
            variationId: item.variationId,
            quantity: item.quantity
          }))
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place order.');

      // Clear sensitive in-memory card fields right after submission
      setCardDraft({
        holderName: '',
        cardNumber: '',
        expiry: '',
        cvv: '',
        sameAsShipping: true,
        billingAddress: ''
      });
      idempotencyRef.current = makeIdempotencyKey();
      clearCart();
      await refreshStore();

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      navigate(
        `/order-confirmation/${encodeURIComponent(
          data.order.referenceNumber
        )}?email=${encodeURIComponent(data.order.customerEmail)}`
      );
    } catch (err) {
      setSubmitError(err.message || 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="ecom-page checkout-page checkout-editorial-surface">
        <div className="checkout-empty-box">
          <h1>Your Shopping Bag Is Empty</h1>
          <p>
            Select a piece from our Hong Kong collection before proceeding to checkout.
          </p>
          <button
            type="button"
            className="ecom-primary-btn"
            onClick={() => navigate('/shop')}
          >
            Explore Catalog
          </button>
        </div>
      </div>
    );
  }

  const destZoneLabel =
    formData.countryCode === 'HK'
      ? 'Hong Kong (Cash on Delivery Permitted)'
      : formData.countryCode === 'PH'
        ? 'Philippines (Online Payment Only)'
        : formData.countryCode
          ? `International (${formData.countryCode}, Online Payment Only)`
          : 'Select destination country';

  const freeAt = rewardConfig?.freeShippingMilestone || 3;
  const discAt = rewardConfig?.discountMilestone || 10;
  const progressPct = Math.min(
    100,
    Math.round(((rewardsInfo.qualifyingCount % discAt || (rewardsInfo.qualifyingCount >= discAt ? discAt : 0)) / discAt) * 100)
  );

  const policyText = storeInfo?.policies?.returns || NO_RETURN_POLICY_COPY;

  return (
    <div className="ecom-page checkout-page checkout-editorial-surface">
      <div className="checkout-container">
        <header className="checkout-page-header">
          <div className="checkout-brand-row">
            <span className="checkout-origin-tag">Hong Kong Boutique</span>
            <span className="checkout-currency-tag">Currency: HKD</span>
          </div>
          <h1 className="checkout-title">Checkout</h1>
          <p className="checkout-subtitle">
            Complete your customer information, verify your shipping destination, and select your preferred HKD payment method below.
          </p>
        </header>

        {/* Section 4: Horizontal Shipping Benefits Strip */}
        <section className="checkout-benefits-wrap" aria-label="Shipping Benefits">
          <ShippingBenefitsBar
            freeShippingMilestone={freeAt}
            discountMilestone={discAt}
            hkShippingRate={shippingConfig?.HK?.rate ?? 25}
          />
        </section>

        <form
          ref={formRef}
          method="POST"
          action="/api/orders"
          className="checkout-grid"
          aria-label="Checkout details and payment"
          onSubmit={handlePlaceOrder}
          noValidate
        >
          {/* LEFT COLUMN: CUSTOMER, SHIPPING, PAYMENT, TERMS & PLACE ORDER */}
          <div className="checkout-form-col">
            {/* Section 1: Customer Information */}
            <fieldset className="ck-card ck-fieldset">
              <legend className="visually-hidden">1. Customer Information</legend>
              <div className="ck-section-head">
                <span className="ck-step-num" aria-hidden="true">1</span>
                <div>
                  <h2 id="ck-sec-customer" className="ck-section-title">
                    Customer Information
                  </h2>
                  <p className="ck-section-desc">
                    Used for order updates and automatic loyalty milestone tracking.
                  </p>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor={`${baseId}-name`} className="form-label">
                  Full Name
                </label>
                <input
                  id={`${baseId}-name`}
                  name="customerName"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  enterKeyHint="next"
                  placeholder="Clarisse Valerio"
                  value={formData.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  data-error={`${baseId}-name-err`}
                  className="ecom-input ck-input"
                />
                <div id={`${baseId}-name-err`} className="field-error-msg">
                  Please enter the recipient&apos;s full name.
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor={`${baseId}-email`} className="form-label">
                    Email Address
                  </label>
                  <input
                    id={`${baseId}-email`}
                    name="customerEmail"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="you@example.com"
                    value={formData.customerEmail}
                    onChange={(e) => updateField('customerEmail', e.target.value)}
                    data-error={`${baseId}-email-err`}
                    className="ecom-input ck-input"
                  />
                  <div id={`${baseId}-email-err`} className="field-error-msg">
                    Enter a valid email address for confirmation and rewards tracking.
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor={`${baseId}-phone`} className="form-label">
                    Contact Number
                  </label>
                  <input
                    id={`${baseId}-phone`}
                    name="customerPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    minLength={7}
                    autoComplete="tel"
                    enterKeyHint="next"
                    placeholder="+852 9766 4217"
                    value={formData.customerPhone}
                    onChange={(e) => updateField('customerPhone', e.target.value)}
                    data-error={`${baseId}-phone-err`}
                    className="ecom-input ck-input"
                  />
                  <div id={`${baseId}-phone-err`} className="field-error-msg">
                    Enter an active phone number with country code.
                  </div>
                </div>
              </div>
            </fieldset>

            {/* Section 2: Shipping Information */}
            <fieldset className="ck-card ck-fieldset">
              <legend className="visually-hidden">2. Shipping Information</legend>
              <div className="ck-section-head">
                <span className="ck-step-num" aria-hidden="true">2</span>
                <div>
                  <h2 id="ck-sec-shipping" className="ck-section-title">
                    Shipping Information
                  </h2>
                  <p className="ck-section-desc">
                    Search your street address or verify your current location to calculate HKD shipping.
                  </p>
                </div>
              </div>

              <div className="smart-address-bar ck-address-bar">
                <label htmlFor={`${baseId}-addr-search`} className="form-label">
                  Address Autocomplete Search (Hong Kong, Philippines, or International)
                </label>
                <div className="smart-addr-controls">
                  <input
                    id={`${baseId}-addr-search`}
                    type="text"
                    autoComplete="off"
                    placeholder="Search street, district, or city (e.g. Queensway HK, Makati)"
                    value={addrQuery}
                    onChange={(e) => setAddrQuery(e.target.value)}
                    className="ecom-input ck-input"
                  />
                  <button
                    type="button"
                    className="ecom-secondary-btn check-location-btn ck-loc-btn"
                    onClick={handleCheckMyLocation}
                    disabled={locLoading}
                  >
                    {locLoading ? 'Detecting...' : 'Check My Location'}
                  </button>
                </div>

                {addrSearching && (
                  <p className="addr-searching-hint">Searching verified addresses...</p>
                )}

                {addrSuggestions.length > 0 && (
                  <ul
                    className="addr-suggestions-list"
                    role="listbox"
                    aria-label="Address suggestions"
                  >
                    {addrSuggestions.map((s, idx) => (
                      <li key={`${s.displayName}-${idx}`}>
                        <button
                          type="button"
                          className="addr-suggestion-item"
                          onClick={() => applySuggestedAddress(s, 'autocomplete')}
                        >
                          <span className="addr-suggestion-main">{s.displayName}</span>
                          <span className={`addr-zone-tag is-${s.destinationZone.toLowerCase()}`}>
                            {s.countryCode}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {locError && (
                  <div className="ecom-alert-banner is-error" role="alert">
                    {locError}
                  </div>
                )}

                {pendingLocationSuggestion && (
                  <div className="location-confirm-banner" role="region" aria-live="polite">
                    <p>
                      Detected location:{' '}
                      <strong>{pendingLocationSuggestion.displayName}</strong>. Apply this detected address?
                    </p>
                    <div className="location-confirm-actions">
                      <button
                        type="button"
                        className="ecom-primary-btn"
                        onClick={() =>
                          applySuggestedAddress(pendingLocationSuggestion, 'geolocation')
                        }
                      >
                        Use Detected Address
                      </button>
                      <button
                        type="button"
                        className="ecom-secondary-btn"
                        onClick={() => setPendingLocationSuggestion(null)}
                      >
                        Keep My Entered Address
                      </button>
                    </div>
                  </div>
                )}

                {locationNotice && (
                  <p className="addr-verified-note">{locationNotice}</p>
                )}
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor={`${baseId}-country`} className="form-label">
                    Destination Country
                  </label>
                  <select
                    id={`${baseId}-country`}
                    name="countryCode"
                    required
                    autoComplete="shipping country"
                    value={formData.countryCode}
                    onChange={(e) => {
                      updateField('countryCode', e.target.value);
                      updateField('addressSource', 'manual');
                    }}
                    data-error={`${baseId}-country-err`}
                    className="ecom-select ck-input"
                  >
                    <option value="">Select destination country...</option>
                    {supportedCountries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                  <div id={`${baseId}-country-err`} className="field-error-msg">
                    Please select your delivery country.
                  </div>
                </div>

                <div className="form-field">
                  <span className="form-label">Destination Status</span>
                  <div
                    className={`destination-status-pill ${
                      formData.countryCode === 'HK'
                        ? 'is-hk'
                        : formData.countryCode === 'PH'
                          ? 'is-ph'
                          : 'is-intl'
                    }`}
                  >
                    <strong>{destZoneLabel}</strong>
                    {formData.countryCode && quote && !quote.shippingAvailable && (
                      <span className="dest-unavail-msg">{quote.shippingError}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor={`${baseId}-street`} className="form-label">
                  Street Address
                </label>
                <input
                  id={`${baseId}-street`}
                  name="addressStreet"
                  type="text"
                  required
                  minLength={5}
                  autoComplete="shipping address-line1"
                  enterKeyHint="next"
                  placeholder="Flat 8A, 88 Queensway, Admiralty"
                  value={formData.addressStreet}
                  onChange={(e) => updateField('addressStreet', e.target.value)}
                  data-error={`${baseId}-street-err`}
                  className="ecom-input ck-input"
                />
                <div id={`${baseId}-street-err`} className="field-error-msg">
                  Enter your complete street address and flat or building number.
                </div>
              </div>

              <div className="form-grid-3">
                <div className="form-field">
                  <label htmlFor={`${baseId}-city`} className="form-label">
                    City or District
                  </label>
                  <input
                    id={`${baseId}-city`}
                    name="addressCity"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="shipping address-level2"
                    enterKeyHint="next"
                    placeholder="Central"
                    value={formData.addressCity}
                    onChange={(e) => updateField('addressCity', e.target.value)}
                    data-error={`${baseId}-city-err`}
                    className="ecom-input ck-input"
                  />
                  <div id={`${baseId}-city-err`} className="field-error-msg">
                    City or district is required.
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor={`${baseId}-prov`} className="form-label">
                    State, Province, or Region
                  </label>
                  <input
                    id={`${baseId}-prov`}
                    name="addressProvince"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="shipping address-level1"
                    enterKeyHint="next"
                    placeholder="Hong Kong Island"
                    value={formData.addressProvince}
                    onChange={(e) => updateField('addressProvince', e.target.value)}
                    data-error={`${baseId}-prov-err`}
                    className="ecom-input ck-input"
                  />
                  <div id={`${baseId}-prov-err`} className="field-error-msg">
                    Region or province is required.
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor={`${baseId}-postal`} className="form-label">
                    Postal Code{' '}
                    {formData.countryCode === 'HK' && (
                      <span className="optional-tag">(optional for HK)</span>
                    )}
                  </label>
                  <input
                    id={`${baseId}-postal`}
                    name="addressPostal"
                    type="text"
                    required={Boolean(formData.countryCode && formData.countryCode !== 'HK')}
                    autoComplete="shipping postal-code"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder={formData.countryCode === 'HK' ? '999077' : '1226'}
                    value={formData.addressPostal}
                    onChange={(e) => updateField('addressPostal', e.target.value)}
                    data-error={`${baseId}-postal-err`}
                    className="ecom-input ck-input"
                  />
                  <div id={`${baseId}-postal-err`} className="field-error-msg">
                    Enter a valid postal code for this country.
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor={`${baseId}-notes`} className="form-label">
                  Delivery Instructions <span className="optional-tag">(optional)</span>
                </label>
                <textarea
                  id={`${baseId}-notes`}
                  name="orderNotes"
                  rows={2}
                  placeholder="Preferred delivery window or concierge instructions"
                  value={formData.orderNotes}
                  onChange={(e) => updateField('orderNotes', e.target.value)}
                  className="ecom-textarea ck-input"
                />
              </div>
            </fieldset>

            {/* Sections 5, 6 & 7: Payment Method, Instructions & Reference / Card Form */}
            <fieldset className="ck-card ck-fieldset">
              <legend className="visually-hidden">3. Payment Method</legend>
              <div className="ck-section-head">
                <span className="ck-step-num" aria-hidden="true">3</span>
                <div>
                  <h2 id="ck-sec-payment" className="ck-section-title">
                    Payment Method
                  </h2>
                  <p className="ck-section-desc">
                    All payments are settled in Hong Kong Dollars (HKD). Select one option to view its instructions.
                  </p>
                </div>
              </div>

              {paymentSwitchNotice && (
                <div className="ecom-alert-banner is-info" role="status">
                  {paymentSwitchNotice}
                </div>
              )}

              <div className="ck-payment-list">
                {availablePaymentMethods.map((method) => {
                  const checked = selectedMethodObj?.key === method.key;
                  return (
                    <div
                      key={method.key}
                      className={`ck-payment-option ${checked ? 'is-selected' : ''}`}
                    >
                      <label className="ck-payment-header">
                        <span className="ck-payment-header-left">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method.key}
                            checked={checked}
                            onChange={() => updateField('paymentMethod', method.key)}
                          />
                          <span className="ck-payment-title">{method.label}</span>
                          {method.isMain && (
                            <span className="ck-primary-tag">Primary</span>
                          )}
                        </span>
                        <span className="ck-payment-header-right">
                          <PaymentProviderLogo methodKey={method.key} />
                        </span>
                      </label>

                      {/* Expanded Sections 6 & 7 (Instructions, Step-by-Step Guide & Proof Upload) */}
                      {checked && (
                        <div className="ck-payment-body">
                          {/* Step-by-step easy instructions per selected payment method */}
                          <div className="ck-steps-guide" aria-label={`How to pay with ${method.label}`}>
                            <div className="ck-steps-guide-title">
                              How to Pay with {method.label} (Step-by-Step)
                            </div>
                            <ol className="ck-steps-guide-list">
                              {getPaymentStepGuide(method, formatCurrency(finalTotal)).map(
                                (stepText, stepIdx) => (
                                  <li key={stepIdx}>
                                    <span className="ck-guide-num">{stepIdx + 1}</span>
                                    <span>{stepText}</span>
                                  </li>
                                )
                              )}
                            </ol>
                          </div>

                          {/* HSBC Bank Transfer QR Code Expanded Flow */}
                          {method.key === 'fps_qr' && (
                            <div className="ck-qr-expanded">
                              <div className="ck-provider-banner">
                                <PaymentProviderLogo methodKey="fps_qr" showWordmark />
                                <span className="ck-currency-chip">HKD Only</span>
                              </div>
                              <div className="payment-qr-layout">
                                <div className="payment-qr-card">
                                  <img
                                    src={method.qrImage || '/images/fps-hk-qr.jpg'}
                                    alt="HSBC Bank Transfer QR Code for Thrifts & Fits by Hershe"
                                    className="payment-qr-img"
                                    width="220"
                                    height="264"
                                  />
                                </div>
                                <div className="payment-qr-details-col">
                                  <p className="payment-instructions-text">
                                    {method.instructions}
                                  </p>
                                  <dl className="ck-merchant-meta">
                                    <div>
                                      <dt>Merchant Name</dt>
                                      <dd>{method.accountName || 'Thrifts & Fits by Hershe'}</dd>
                                    </div>
                                    <div>
                                      <dt>Merchant Location</dt>
                                      <dd>{method.merchantLocation || 'Hong Kong'}</dd>
                                    </div>
                                    <div>
                                      <dt>Currency</dt>
                                      <dd>HKD</dd>
                                    </div>
                                    <div>
                                      <dt>FPS / Account Number</dt>
                                      <dd className="ck-copy-row">
                                        <strong>{method.accountNumber || '+852 97664217'}</strong>
                                        <button
                                          type="button"
                                          className="copy-mini-btn"
                                          onClick={() =>
                                            handleCopyAccount(method.accountNumber || '+852 97664217')
                                          }
                                        >
                                          Copy Account Number
                                        </button>
                                      </dd>
                                    </div>
                                    <div>
                                      <dt>Exact Amount Due</dt>
                                      <dd>
                                        <strong>{formatCurrency(finalTotal)}</strong>
                                      </dd>
                                    </div>
                                  </dl>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Alipay Expanded Flow */}
                          {method.key === 'alipay_fps' && (
                            <div className="ck-alipay-expanded">
                              <div className="ck-provider-banner">
                                <PaymentProviderLogo methodKey="alipay_fps" showWordmark />
                                <span className="ck-currency-chip">HKD</span>
                              </div>
                              <p className="payment-instructions-text">
                                {method.instructions}
                              </p>
                              <dl className="ck-merchant-meta">
                                <div>
                                  <dt>Merchant Name</dt>
                                  <dd>{method.accountName || 'Thrifts & Fits by Hershe'}</dd>
                                </div>
                                <div>
                                  <dt>Merchant Location</dt>
                                  <dd>{method.merchantLocation || 'Hong Kong'}</dd>
                                </div>
                                <div>
                                  <dt>Alipay / FPS Account</dt>
                                  <dd className="ck-copy-row">
                                    <strong>{method.accountNumber || '+852 97664217'}</strong>
                                    <button
                                      type="button"
                                      className="copy-mini-btn"
                                      onClick={() =>
                                        handleCopyAccount(method.accountNumber || '+852 97664217')
                                      }
                                    >
                                      Copy Account Number
                                    </button>
                                  </dd>
                                </div>
                                <div>
                                  <dt>Exact Amount Due</dt>
                                  <dd>
                                    <strong>{formatCurrency(finalTotal)}</strong>
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          )}

                          {/* Proof of Payment Screenshot Upload + Reference Number (Required for Bank Transfer QR & Alipay, optional on card fallback) */}
                          {(method.requiresReference ||
                            (method.key !== 'cod' && !method.gatewayReady)) && (
                            <div className="ck-proof-section">
                              <div className="form-field">
                                <label htmlFor={`${baseId}-proof-file`} className="form-label">
                                  Proof of Payment Screenshot{' '}
                                  {method.requiresReference ? (
                                    <span className="ck-req-tag">Required</span>
                                  ) : (
                                    <span className="optional-tag">(Optional if paid via concierge link)</span>
                                  )}
                                </label>
                                <p className="ck-field-hint">
                                  Saved securely in our database for order verification. Accepted formats: PNG, JPG, or WebP.
                                </p>

                                <div className="ck-proof-upload-box">
                                  <label
                                    htmlFor={`${baseId}-proof-file`}
                                    className="ecom-secondary-btn ck-proof-upload-btn"
                                  >
                                    {uploadingProof
                                      ? 'Processing Screenshot...'
                                      : formData.paymentProofImage
                                        ? 'Replace Payment Screenshot'
                                        : 'Upload Payment Screenshot'}
                                    <input
                                      id={`${baseId}-proof-file`}
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      hidden
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        setProofError('');
                                        setSubmitError('');
                                        setUploadingProof(true);
                                        try {
                                          const dataUrl = await compressProofImageFile(file);
                                          setFormData((prev) => ({
                                            ...prev,
                                            paymentProofImage: dataUrl,
                                            paymentProofName: file.name
                                          }));
                                          showToast('Payment proof screenshot attached.');
                                        } catch (err) {
                                          setProofError(
                                            err.message || 'Could not process screenshot.'
                                          );
                                        } finally {
                                          setUploadingProof(false);
                                          e.target.value = '';
                                        }
                                      }}
                                    />
                                  </label>

                                  {formData.paymentProofImage && (
                                    <div className="ck-proof-preview-card">
                                      <img
                                        src={formData.paymentProofImage}
                                        alt="Uploaded payment proof preview"
                                        className="ck-proof-preview-img"
                                        width="64"
                                        height="64"
                                      />
                                      <div className="ck-proof-preview-meta">
                                        <strong>
                                          {formData.paymentProofName || 'Payment Screenshot Ready'}
                                        </strong>
                                        <span>Attached &amp; ready to save</span>
                                      </div>
                                      <button
                                        type="button"
                                        className="ecom-secondary-btn is-danger ck-proof-remove-btn"
                                        onClick={() =>
                                          setFormData((prev) => ({
                                            ...prev,
                                            paymentProofImage: '',
                                            paymentProofName: ''
                                          }))
                                        }
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {proofError && (
                                  <p className="ck-inline-err" role="alert">
                                    {proofError}
                                  </p>
                                )}
                              </div>

                              <div className="form-field payment-ref-field">
                                <label htmlFor={`${baseId}-payref`} className="form-label">
                                  Transaction Reference Number{' '}
                                  <span className="optional-tag">(Optional, helpful for faster checking)</span>
                                </label>
                                <input
                                  id={`${baseId}-payref`}
                                  name="paymentReference"
                                  type="text"
                                  autoCorrect="off"
                                  autoCapitalize="characters"
                                  spellCheck={false}
                                  enterKeyHint="done"
                                  placeholder="e.g. FPS or Alipay reference number on your receipt"
                                  value={formData.paymentReference}
                                  onChange={(e) => updateField('paymentReference', e.target.value)}
                                  className="ecom-input ck-input"
                                />
                              </div>
                            </div>
                          )}

                          {/* Mastercard Expanded Validated Card Form */}
                          {method.key === 'mastercard' && (
                            <div className="ck-card-expanded">
                              <div className="ck-provider-banner">
                                <PaymentProviderLogo methodKey="mastercard" showWordmark />
                                <span className="ck-currency-chip">HKD</span>
                              </div>
                              <p className="payment-instructions-text">
                                {method.instructions} Amount to authorize:{' '}
                                <strong>{formatCurrency(finalTotal)}</strong>.
                              </p>
                              {!method.gatewayReady && (
                                <div className="ck-gateway-notice" role="status">
                                  Live automated card processing is pending gateway key configuration. Submitting this form validates your card fields securely without storing raw card numbers or CVV codes, and creates your order as Pending Payment for secure payment link completion.
                                </div>
                              )}
                              <div className="form-field">
                                <label htmlFor={`${baseId}-mc-holder`} className="form-label">
                                  Cardholder Name
                                </label>
                                <input
                                  id={`${baseId}-mc-holder`}
                                  type="text"
                                  autoComplete="cc-name"
                                  enterKeyHint="next"
                                  aria-invalid={cardErrors.holderName ? 'true' : undefined}
                                  placeholder="Name on Mastercard"
                                  value={cardDraft.holderName}
                                  onChange={(e) => {
                                    setCardDraft((c) => ({ ...c, holderName: e.target.value }));
                                    setCardErrors((er) => ({ ...er, holderName: '' }));
                                  }}
                                  className="ecom-input ck-input"
                                />
                                {cardErrors.holderName && (
                                  <p className="ck-inline-err">{cardErrors.holderName}</p>
                                )}
                              </div>

                              <div className="form-field">
                                <label htmlFor={`${baseId}-mc-num`} className="form-label">
                                  Card Number
                                </label>
                                <div className="ck-input-action-wrap">
                                  <input
                                    id={`${baseId}-mc-num`}
                                    type={showCardNumber ? 'text' : 'password'}
                                    inputMode="numeric"
                                    autoComplete="cc-number"
                                    enterKeyHint="next"
                                    aria-invalid={cardErrors.cardNumber ? 'true' : undefined}
                                    placeholder="5123 4567 8901 2345"
                                    value={cardDraft.cardNumber}
                                    onChange={(e) => {
                                      setCardDraft((c) => ({
                                        ...c,
                                        cardNumber: formatCardGroups(e.target.value)
                                      }));
                                      setCardErrors((er) => ({ ...er, cardNumber: '' }));
                                    }}
                                    className="ecom-input ck-input"
                                  />
                                  <button
                                    type="button"
                                    className="ck-visibility-toggle"
                                    aria-pressed={showCardNumber}
                                    aria-label={showCardNumber ? 'Hide card number' : 'Show card number'}
                                    onClick={() => setShowCardNumber((s) => !s)}
                                  >
                                    {showCardNumber ? 'Hide' : 'Show'}
                                  </button>
                                </div>
                                {cardErrors.cardNumber && (
                                  <p className="ck-inline-err">{cardErrors.cardNumber}</p>
                                )}
                              </div>

                              <div className="form-grid-2">
                                <div className="form-field">
                                  <label htmlFor={`${baseId}-mc-exp`} className="form-label">
                                    Expiration Date
                                  </label>
                                  <span id={`${baseId}-mc-exp-hint`} className="ck-field-hint">
                                    Format: MM/YY
                                  </span>
                                  <input
                                    id={`${baseId}-mc-exp`}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="cc-exp"
                                    enterKeyHint="next"
                                    aria-describedby={`${baseId}-mc-exp-hint`}
                                    aria-invalid={cardErrors.expiry ? 'true' : undefined}
                                    placeholder="MM/YY"
                                    maxLength={5}
                                    value={cardDraft.expiry}
                                    onChange={(e) => {
                                      setCardDraft((c) => ({
                                        ...c,
                                        expiry: formatExpiryInput(e.target.value)
                                      }));
                                      setCardErrors((er) => ({ ...er, expiry: '' }));
                                    }}
                                    className="ecom-input ck-input"
                                  />
                                  {cardErrors.expiry && (
                                    <p className="ck-inline-err">{cardErrors.expiry}</p>
                                  )}
                                </div>

                                <div className="form-field">
                                  <label htmlFor={`${baseId}-mc-cvv`} className="form-label">
                                    CVV / Security Code
                                  </label>
                                  <span id={`${baseId}-mc-cvv-hint`} className="ck-field-hint">
                                    3 or 4 digits on your card
                                  </span>
                                  <input
                                    id={`${baseId}-mc-cvv`}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="cc-csc"
                                    enterKeyHint="done"
                                    aria-describedby={`${baseId}-mc-cvv-hint`}
                                    aria-invalid={cardErrors.cvv ? 'true' : undefined}
                                    placeholder="123"
                                    maxLength={4}
                                    value={cardDraft.cvv}
                                    onChange={(e) => {
                                      setCardDraft((c) => ({
                                        ...c,
                                        cvv: e.target.value.replace(/\D/g, '').slice(0, 4)
                                      }));
                                      setCardErrors((er) => ({ ...er, cvv: '' }));
                                    }}
                                    className="ecom-input ck-input"
                                  />
                                  {cardErrors.cvv && (
                                    <p className="ck-inline-err">{cardErrors.cvv}</p>
                                  )}
                                </div>
                              </div>

                              <label className="ck-checkbox-row">
                                <input
                                  type="checkbox"
                                  checked={cardDraft.sameAsShipping}
                                  onChange={(e) =>
                                    setCardDraft((c) => ({
                                      ...c,
                                      sameAsShipping: e.target.checked
                                    }))
                                  }
                                />
                                <span>Billing address is the same as shipping address</span>
                              </label>

                              {!cardDraft.sameAsShipping && (
                                <div className="form-field">
                                  <label htmlFor={`${baseId}-mc-bill`} className="form-label">
                                    Billing Address
                                  </label>
                                  <input
                                    id={`${baseId}-mc-bill`}
                                    type="text"
                                    autoComplete="billing street-address"
                                    enterKeyHint="done"
                                    aria-invalid={cardErrors.billingAddress ? 'true' : undefined}
                                    placeholder="Complete billing street, city, and postal code"
                                    value={cardDraft.billingAddress}
                                    onChange={(e) => {
                                      setCardDraft((c) => ({
                                        ...c,
                                        billingAddress: e.target.value
                                      }));
                                      setCardErrors((er) => ({ ...er, billingAddress: '' }));
                                    }}
                                    className="ecom-input ck-input"
                                  />
                                  {cardErrors.billingAddress && (
                                    <p className="ck-inline-err">{cardErrors.billingAddress}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* UnionPay Expanded Flow */}
                          {method.key === 'unionpay' && (
                            <div className="ck-unionpay-expanded">
                              <div className="ck-provider-banner">
                                <PaymentProviderLogo methodKey="unionpay" />
                                <span className="ck-currency-chip">HKD</span>
                              </div>
                              <p className="payment-instructions-text">
                                {method.instructions} Amount due:{' '}
                                <strong>{formatCurrency(finalTotal)}</strong>.
                              </p>
                              {method.gatewayReady ? (
                                <p className="ck-gateway-ready-msg">
                                  After clicking Place Order, you will be redirected to our encrypted HKD UnionPay gateway session.
                                </p>
                              ) : (
                                <div className="ck-gateway-notice" role="status">
                                  Hosted UnionPay gateway settlement requires live merchant API credentials on the server. Submitting your order records it as Pending Payment so our Hong Kong concierge (+852 97664217) can provide a verified HKD UnionPay payment link.
                                </div>
                              )}
                            </div>
                          )}

                          {/* Hong Kong Cash on Delivery Expanded Flow */}
                          {method.key === 'cod' && (
                            <div className="ck-cod-expanded">
                              <p className="payment-instructions-text">
                                {method.instructions} Amount payable in HKD upon delivery:{' '}
                                <strong>{formatCurrency(finalTotal)}</strong>.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {/* Section 8: Terms and Conditions & No Refund / No Return Acknowledgment */}
            <fieldset className="ck-card ck-fieldset">
              <legend className="visually-hidden">4. Terms and Conditions</legend>
              <div className="ck-section-head">
                <span className="ck-step-num" aria-hidden="true">4</span>
                <div>
                  <h2 id="ck-sec-terms" className="ck-section-title">
                    Terms and Conditions
                  </h2>
                  <p className="ck-section-desc">
                    Review our final sale policy before placing your order.
                  </p>
                </div>
              </div>

              <div className="ck-policy-box">
                <h3>No Refund and No Return Policy</h3>
                <p>{policyText}</p>
              </div>

              <label className="ck-policy-ack">
                <input
                  id={`${baseId}-policy-ack`}
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => {
                    setPolicyAccepted(e.target.checked);
                    setPolicyError('');
                  }}
                />
                <span>
                  I have read and understood the No Refund and No Return Policy. I confirm that my order details are correct before proceeding with payment.
                </span>
              </label>

              {policyError && (
                <div className="ecom-alert-banner is-error" role="alert">
                  {policyError}
                </div>
              )}

              {submitError && (
                <div className="ecom-alert-banner is-error" role="alert">
                  {submitError}
                </div>
              )}

              {/* Section 9: Final Place Order Button */}
              <div className="checkout-step-actions">
                <button
                  type="button"
                  className="ecom-secondary-btn"
                  onClick={() => navigate('/shop')}
                >
                  Return to Shop
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    Boolean(quote && !quote.shippingAvailable && formData.countryCode)
                  }
                  className="ecom-primary-btn ck-place-order-btn"
                >
                  {submitting
                    ? 'Processing Order...'
                    : `Place Order · ${formatCurrency(finalTotal)}`}
                </button>
              </div>
            </fieldset>
          </div>

          {/* RIGHT COLUMN: SECTION 3 ORDER SUMMARY & LOYALTY REWARD PROGRESS */}
          <aside className="checkout-summary-col" aria-labelledby="ck-sec-summary">
            <div className="checkout-summary-card ck-summary-card">
              <div className="ck-summary-header">
                <h2 id="ck-sec-summary" className="summary-card-title">
                  Order Summary
                </h2>
                <span className="ck-currency-chip">HKD</span>
              </div>

              <ul className="summary-items-list">
                {cart.map((item) => (
                  <li key={item.cartKey} className="summary-mini-item">
                    <div className="summary-mini-thumb-wrap">
                      <img src={item.image} alt={item.name} width="56" height="56" />
                      <span className="summary-qty-badge">{item.quantity}</span>
                    </div>
                    <div className="summary-mini-info">
                      <strong>{item.name}</strong>
                      <div className="summary-mini-meta-row">
                        <span
                          className={`cart-collection-badge is-${item.collectionKey || 'thrifts-and-fits'}`}
                        >
                          {item.collectionLabel || 'THRFTS & FTS'}
                        </span>
                        <span>{item.variationName}</span>
                      </div>
                    </div>
                    <span className="summary-mini-price">
                      {formatCurrency(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Automated Customer Order Reward Progress */}
              <div className="checkout-reward-panel" aria-live="polite">
                <div className="reward-panel-top">
                  <span className={`reward-status-badge is-${rewardsInfo.rewardTier || 'regular'}`}>
                    {rewardsInfo.freeShippingUnlocked
                      ? rewardsInfo.loyaltyDiscountUnlocked
                        ? '10 completed orders: Free Shipping + Discount Unlocked'
                        : '3 completed orders: Free Shipping Unlocked'
                      : 'Loyalty Shipping Rewards'}
                  </span>
                  <span className="reward-count-pill">
                    {rewardsInfo.qualifyingCount} completed{' '}
                    {rewardsInfo.qualifyingCount === 1 ? 'order' : 'orders'}
                  </span>
                </div>

                <div className="ck-loyalty-bar" aria-hidden="true">
                  <div
                    className="ck-loyalty-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <p className="reward-hint-copy">{rewardsInfo.nextHintLabel}</p>
                {rewardsInfo.freeShippingUnlocked && (
                  <p className="reward-unlock-notice">
                    {rewardsInfo.loyaltyDiscountUnlocked
                      ? 'Free shipping and your 10-order loyalty discount are automatically applied.'
                      : 'Complimentary shipping is automatically applied to this order.'}
                  </p>
                )}
              </div>

              {quoteError && (
                <p className="promo-feedback is-error">{quoteError}</p>
              )}

              {!igFollowUnlocked ? (
                <div className="ck-ig-follow-box">
                  <span>Follow <strong>@tnf_hershechoco</strong> to get 10% off your order</span>
                  <a
                    href={OFFICIAL_INSTAGRAM_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="ig-follow-btn is-compact"
                    onClick={() => claimIgFollowDiscount()}
                  >
                    <InstagramIcon />
                    <span>Follow · Get 10% Off</span>
                  </a>
                </div>
              ) : quote?.followDiscountAlreadyUsed ? (
                <div className="ck-ig-follow-box is-used">
                  <span>@tnf_hershechoco 10% follow discount was already claimed on an earlier order.</span>
                </div>
              ) : null}

              <div className="cart-summary-lines checkout-totals-block">
                <div className="cart-summary-line">
                  <span>Product Subtotal</span>
                  <span>{formatCurrency(cartSubtotal)}</span>
                </div>
                <div className="cart-summary-line">
                  <span>
                    Shipping Fee{' '}
                    {formData.countryCode ? `(${formData.countryCode})` : ''}
                  </span>
                  <span>
                    {quoteLoading ? (
                      'Calculating...'
                    ) : !formData.countryCode ? (
                      'Select country'
                    ) : !shippingAvailable ? (
                      'Unavailable'
                    ) : computedShipping === 0 ? (
                      <strong className="free-ship-text">FREE</strong>
                    ) : (
                      formatCurrency(computedShipping)
                    )}
                  </span>
                </div>
                <div className={`cart-summary-line ${discountAmount > 0 ? 'is-discount' : ''}`}>
                  <span>
                    {discountAmount > 0
                      ? quote?.discountLabel ||
                        (igFollowUnlocked
                          ? 'Instagram Follow Discount (10% off @tnf_hershechoco)'
                          : 'Loyalty Discount')
                      : 'Discount'}
                  </span>
                  <span className="ck-nowrap-amount">
                    {discountAmount > 0
                      ? `−${formatCurrency(discountAmount)}`
                      : 'None'}
                  </span>
                </div>
                <div className="cart-summary-line is-total">
                  <span>Final Amount Due (HKD)</span>
                  <span className="ck-nowrap-amount">{formatCurrency(finalTotal)}</span>
                </div>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
