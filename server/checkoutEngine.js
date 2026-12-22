import crypto from 'node:crypto';

export function formatHkd(amount) {
  const num = Number(amount || 0);
  return `HK$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export const DEFAULT_NO_RETURN_POLICY =
  'All purchases are final. We do not accept returns, exchanges, or refunds once an order has been confirmed and processed. Customers are responsible for reviewing their selected products, sizes, quantities, shipping information, and order details before completing their purchase. Nothing in this policy limits statutory rights under applicable Hong Kong law.';

export const DEFAULT_REWARD_CONFIG = {
  freeShippingMilestone: 3,
  discountMilestone: 10,
  discountType: 'percent', // 'percent' | 'fixed'
  discountValue: 15
};

export const DEFAULT_SHIPPING_CONFIG = {
  HK: { enabled: true, label: 'Hong Kong', rate: 25, codEnabled: true },
  PH: { enabled: true, label: 'Philippines', rate: 45, codEnabled: false },
  INTL: { enabled: true, label: 'Other International', rate: 95, codEnabled: false }
};

export const SUPPORTED_COUNTRIES = [
  { code: 'HK', name: 'Hong Kong', zone: 'HK' },
  { code: 'PH', name: 'Philippines', zone: 'PH' },
  { code: 'SG', name: 'Singapore', zone: 'INTL' },
  { code: 'JP', name: 'Japan', zone: 'INTL' },
  { code: 'TW', name: 'Taiwan', zone: 'INTL' },
  { code: 'KR', name: 'South Korea', zone: 'INTL' },
  { code: 'MY', name: 'Malaysia', zone: 'INTL' },
  { code: 'US', name: 'United States', zone: 'INTL' },
  { code: 'GB', name: 'United Kingdom', zone: 'INTL' },
  { code: 'AU', name: 'Australia', zone: 'INTL' },
  { code: 'CA', name: 'Canada', zone: 'INTL' },
  { code: 'FR', name: 'France', zone: 'INTL' },
  { code: 'DE', name: 'Germany', zone: 'INTL' },
  { code: 'AE', name: 'United Arab Emirates', zone: 'INTL' }
];

const CURATED_ADDRESS_DIRECTORY = [
  {
    displayName: "88 Queensway, Admiralty, Hong Kong",
    street: '88 Queensway, Pacific Place',
    city: 'Admiralty',
    province: 'Hong Kong Island',
    postalCode: '999077',
    countryCode: 'HK',
    countryName: 'Hong Kong'
  },
  {
    displayName: "15 Queen's Road Central, Central, Hong Kong",
    street: "15 Queen's Road Central",
    city: 'Central',
    province: 'Hong Kong Island',
    postalCode: '999077',
    countryCode: 'HK',
    countryName: 'Hong Kong'
  },
  {
    displayName: '18 Canton Road, Tsim Sha Tsui, Kowloon, Hong Kong',
    street: '18 Canton Road, Harbour City',
    city: 'Tsim Sha Tsui',
    province: 'Kowloon',
    postalCode: '999077',
    countryCode: 'HK',
    countryName: 'Hong Kong'
  },
  {
    displayName: '500 Hennessy Road, Causeway Bay, Hong Kong',
    street: '500 Hennessy Road',
    city: 'Causeway Bay',
    province: 'Hong Kong Island',
    postalCode: '999077',
    countryCode: 'HK',
    countryName: 'Hong Kong'
  },
  {
    displayName: '201 Nathan Road, Jordan, Kowloon, Hong Kong',
    street: '201 Nathan Road',
    city: 'Jordan',
    province: 'Kowloon',
    postalCode: '999077',
    countryCode: 'HK',
    countryName: 'Hong Kong'
  },
  {
    displayName: '12 Paseo de Roxas, Bel-Air, Makati City, 1209 Metro Manila, Philippines',
    street: '12 Paseo de Roxas, Brgy. Bel-Air',
    city: 'Makati City',
    province: 'Metro Manila',
    postalCode: '1209',
    countryCode: 'PH',
    countryName: 'Philippines'
  },
  {
    displayName: '5th Avenue, Bonifacio Global City, Taguig, 1634 Metro Manila, Philippines',
    street: '5th Avenue corner 28th Street, BGC',
    city: 'Taguig',
    province: 'Metro Manila',
    postalCode: '1634',
    countryCode: 'PH',
    countryName: 'Philippines'
  },
  {
    displayName: 'Ortigas Avenue, San Juan, 1502 Metro Manila, Philippines',
    street: 'Ortigas Avenue, Greenhills',
    city: 'San Juan',
    province: 'Metro Manila',
    postalCode: '1502',
    countryCode: 'PH',
    countryName: 'Philippines'
  },
  {
    displayName: 'Cardinal Rosales Ave, Cebu Business Park, Cebu City, 6000 Cebu, Philippines',
    street: 'Cardinal Rosales Ave, Cebu Business Park',
    city: 'Cebu City',
    province: 'Cebu',
    postalCode: '6000',
    countryCode: 'PH',
    countryName: 'Philippines'
  },
  {
    displayName: '2 Orchard Turn, ION Orchard, 238801 Singapore',
    street: '2 Orchard Turn',
    city: 'Singapore',
    province: 'Central Region',
    postalCode: '238801',
    countryCode: 'SG',
    countryName: 'Singapore'
  },
  {
    displayName: '4-12-10 Ginza, Chuo-ku, Tokyo 104-0061, Japan',
    street: '4-12-10 Ginza, Chuo-ku',
    city: 'Tokyo',
    province: 'Tokyo',
    postalCode: '104-0061',
    countryCode: 'JP',
    countryName: 'Japan'
  },
  {
    displayName: '160 New Bond Street, Mayfair, London W1S 4PF, United Kingdom',
    street: '160 New Bond Street, Mayfair',
    city: 'London',
    province: 'Greater London',
    postalCode: 'W1S 4PF',
    countryCode: 'GB',
    countryName: 'United Kingdom'
  },
  {
    displayName: '450 Sutter Street, San Francisco, CA 94108, United States',
    street: '450 Sutter Street',
    city: 'San Francisco',
    province: 'California',
    postalCode: '94108',
    countryCode: 'US',
    countryName: 'United States'
  }
];

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 7 ? digits : '';
}

export function normalizeCountryCode(rawCode) {
  const clean = String(rawCode || '').trim().toUpperCase();
  if (!clean) return '';
  if (clean === 'HKG' || clean === 'HONG KONG' || clean === 'HK SAR') return 'HK';
  if (clean === 'PHL' || clean === 'PHILIPPINES' || clean === 'RP') return 'PH';
  if (/^[A-Z]{2}$/.test(clean)) return clean;
  if (clean === 'OTHER' || clean === 'INTL') return 'INTL';
  return '';
}

export function getCountryName(countryCode) {
  const found = SUPPORTED_COUNTRIES.find((c) => c.code === countryCode);
  if (found) return found.name;
  if (countryCode === 'INTL') return 'International Destination';
  return countryCode || 'Unknown';
}

export function classifyDestinationZone(countryCode) {
  const cc = normalizeCountryCode(countryCode);
  if (!cc) return '';
  if (cc === 'HK') return 'HK';
  if (cc === 'PH') return 'PH';
  return 'INTL';
}

/**
 * Validates structured address completeness & ISO country consistency.
 * Rejects incomplete addresses, invalid postal formats for PH/US/etc., or text conflicting with countryCode.
 */
export function validateAddressPayload(addr = {}) {
  const street = String(addr.addressStreet || addr.street || '').trim();
  const city = String(addr.addressCity || addr.city || '').trim();
  const province = String(addr.addressProvince || addr.province || '').trim();
  const postal = String(addr.addressPostal || addr.postalCode || '').trim();
  const countryCode = normalizeCountryCode(addr.countryCode);

  const errors = [];
  if (!countryCode) {
    errors.push('Please select or verify your delivery country.');
  }
  if (street.length < 5) {
    errors.push('Please provide a complete street address (at least 5 characters).');
  }
  if (city.length < 2) {
    errors.push('Please enter your city or district.');
  }
  if (province.length < 2) {
    errors.push('Please enter your state, province, or region.');
  }

  // Country-specific postal code checks
  if (countryCode === 'PH') {
    if (!/^\d{4}$/.test(postal)) {
      errors.push('Philippine addresses require a valid 4-digit postal code (e.g. 1209).');
    }
  } else if (countryCode === 'SG') {
    if (postal && !/^\d{6}$/.test(postal)) {
      errors.push('Singapore postal codes must be 6 digits.');
    }
  } else if (countryCode === 'US') {
    if (!/^\d{5}(-\d{4})?$/.test(postal)) {
      errors.push('United States addresses require a valid 5-digit ZIP code.');
    }
  } else if (countryCode && countryCode !== 'HK') {
    if (!postal || postal.length < 3) {
      errors.push('Please enter a valid postal or ZIP code for international delivery.');
    }
  } else if (countryCode === 'HK' && postal) {
    if (!/^[A-Z0-9\-\s]{3,12}$/i.test(postal)) {
      errors.push('Invalid Hong Kong postal format.');
    }
  }

  // Reject contradictory country mentions inside province/street when user picked another country manually
  const lowerBlob = `${street} ${city} ${province}`.toLowerCase();
  if (countryCode === 'HK' && /\b(philippines|manila|makati|cebu|davao|quezon city)\b/i.test(lowerBlob)) {
    errors.push(
      'Address fields mention Philippines locations while country is set to Hong Kong (HK). Please verify your delivery address.'
    );
  }
  if (countryCode === 'PH' && /\b(hong kong|kowloon|tsim sha tsui|causeway bay)\b/i.test(lowerBlob)) {
    errors.push(
      'Address fields mention Hong Kong locations while country is set to Philippines (PH). Please verify your delivery address.'
    );
  }

  const destinationZone = classifyDestinationZone(countryCode);
  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      street,
      city,
      province,
      postalCode: postal,
      countryCode,
      countryName: getCountryName(countryCode),
      destinationZone
    }
  };
}

function normalizeNominatimItem(item) {
  const addr = item?.address || {};
  let cc = normalizeCountryCode(addr.country_code);
  const regionBlob = `${addr.city || ''} ${addr.state || ''} ${addr.region || ''} ${addr.county || ''} ${item?.display_name || ''}`;
  // OpenStreetMap Nominatim returns country_code "cn" for Hong Kong SAR; map explicitly to ISO HK
  if ((cc === 'CN' || !cc) && /\bHong Kong\b|香港/i.test(regionBlob)) {
    cc = 'HK';
  }
  const road = [addr.house_number, addr.road, addr.suburb || addr.neighbourhood]
    .filter(Boolean)
    .join(', ');
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.city_district ||
    addr.county ||
    '';
  const province =
    addr.state ||
    addr.region ||
    addr.province ||
    (cc === 'HK' ? addr.suburb || 'Hong Kong' : city);
  return {
    displayName: item.display_name || [road, city, province, cc === 'HK' ? 'Hong Kong' : addr.country].filter(Boolean).join(', '),
    street: road || String(item.display_name || '').split(',')[0] || '',
    city: city || province || '',
    province: province || city || '',
    postalCode: addr.postcode || (cc === 'HK' ? '999077' : ''),
    countryCode: cc,
    countryName: cc === 'HK' ? 'Hong Kong' : (addr.country || getCountryName(cc)),
    destinationZone: classifyDestinationZone(cc),
    lat: item.lat ? Number(item.lat) : null,
    lng: item.lon ? Number(item.lon) : null,
    source: 'nominatim'
  };
}

export async function searchAddressSuggestions(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];

  const ql = q.toLowerCase();
  const localMatches = CURATED_ADDRESS_DIRECTORY.filter(
    (entry) =>
      entry.displayName.toLowerCase().includes(ql) ||
      entry.city.toLowerCase().includes(ql) ||
      entry.countryName.toLowerCase().includes(ql) ||
      entry.street.toLowerCase().includes(ql)
  ).map((entry) => ({
    ...entry,
    destinationZone: classifyDestinationZone(entry.countryCode),
    source: 'directory'
  }));

  // Query Nominatim with short timeout; combine cleanly with curated structured directory
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`,
      {
        headers: {
          'User-Agent': 'ThriftsAndFitsByHershe/2.0 (aeloveu1994@gmail.com)',
          'Accept-Language': 'en'
        },
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) {
        const remote = json
          .map(normalizeNominatimItem)
          .filter((item) => item.countryCode && item.street);
        const merged = [...remote];
        for (const loc of localMatches) {
          if (!merged.some((r) => r.countryCode === loc.countryCode && r.city === loc.city)) {
            merged.push(loc);
          }
        }
        return merged.slice(0, 6);
      }
    }
  } catch {
    // Offline or timeout fallback below
  }

  return localMatches.slice(0, 6);
}

export async function reverseGeocodeCoords(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng) || Math.abs(numLat) > 90 || Math.abs(numLng) > 180) {
    throw new Error('Invalid coordinates received from browser location services.');
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(
        numLat
      )}&lon=${encodeURIComponent(numLng)}`,
      {
        headers: {
          'User-Agent': 'ThriftsAndFitsByHershe/2.0 (aeloveu1994@gmail.com)',
          'Accept-Language': 'en'
        },
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const normalized = normalizeNominatimItem(json);
      if (normalized.countryCode) {
        return { ...normalized, source: 'geolocation-nominatim' };
      }
    }
  } catch {
    // Fallback strictly by verified geographic bounding boxes (never defaulting blindly to PH)
  }

  // Verified Hong Kong SAR bounds
  if (numLat >= 22.15 && numLat <= 22.58 && numLng >= 113.83 && numLng <= 114.44) {
    return {
      displayName: "Central, Hong Kong",
      street: "15 Queen's Road Central",
      city: 'Central',
      province: 'Hong Kong',
      postalCode: '999077',
      countryCode: 'HK',
      countryName: 'Hong Kong',
      destinationZone: 'HK',
      lat: numLat,
      lng: numLng,
      source: 'geolocation-bbox'
    };
  }
  // Verified Philippine archipelago bounds
  if (numLat >= 4.5 && numLat <= 21.2 && numLng >= 116.8 && numLng <= 126.7) {
    return {
      displayName: 'Makati City, Metro Manila, Philippines',
      street: '12 Paseo de Roxas, Brgy. Bel-Air',
      city: 'Makati City',
      province: 'Metro Manila',
      postalCode: '1209',
      countryCode: 'PH',
      countryName: 'Philippines',
      destinationZone: 'PH',
      lat: numLat,
      lng: numLng,
      source: 'geolocation-bbox'
    };
  }
  // Singapore bounds
  if (numLat >= 1.15 && numLat <= 1.48 && numLng >= 103.6 && numLng <= 104.05) {
    return {
      displayName: '2 Orchard Turn, Singapore',
      street: '2 Orchard Turn',
      city: 'Singapore',
      province: 'Central Region',
      postalCode: '238801',
      countryCode: 'SG',
      countryName: 'Singapore',
      destinationZone: 'INTL',
      lat: numLat,
      lng: numLng,
      source: 'geolocation-bbox'
    };
  }

  throw new Error('Unable to reverse-geocode your exact address. Please enter your address manually.');
}

/**
 * Qualifying order rule:
 * ONLY paid & confirmed/completed orders count.
 * Excludes Cancelled, Pending, Awaiting Payment, Unpaid, Refunded, Failed orders.
 */
export function isQualifyingOrderRow(row) {
  if (!row) return false;
  const orderStatus = String(row.order_status || '').trim();
  const paymentStatus = String(row.payment_status || '').trim();
  if (paymentStatus !== 'Paid') return false;
  const validStatuses = new Set([
    'Payment Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Delivered',
    'Completed'
  ]);
  return validStatuses.has(orderStatus);
}

/**
 * Reads customer's qualifying orders from SQLite using email + verified phone
 * and computes exact milestone eligibility without relying on browser storage.
 */
export async function computeCustomerRewardStatus(db, rewardConfig, customerEmail, customerPhone) {
  const cfg = { ...DEFAULT_REWARD_CONFIG, ...(rewardConfig || {}) };
  const freeAt = Math.max(1, Number(cfg.freeShippingMilestone || 3));
  const discAt = Math.max(freeAt + 1, Number(cfg.discountMilestone || 10));
  const cleanEmail = normalizeEmail(customerEmail);
  const cleanPhone = normalizePhone(customerPhone);

  if (!cleanEmail && !cleanPhone) {
    return {
      identified: false,
      customerKey: '',
      qualifyingCount: 0,
      cycleCount: 0,
      rewardTier: 'regular',
      freeShippingUnlocked: false,
      loyaltyDiscountUnlocked: false,
      ordersUntilFreeShipping: freeAt,
      ordersUntilDiscount: discAt,
      milestoneTarget: freeAt,
      milestone10AlreadyRedeemed: false,
      statusLabel: `${freeAt} more orders to unlock Free Shipping`,
      nextHintLabel: `${freeAt} Qualifying Orders Needed for Free Shipping`,
      discountConfig: {
        discountType: cfg.discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: Math.max(0, Number(cfg.discountValue || 0))
      },
      qualifyingOrderIds: []
    };
  }

  // Match all orders tied to either verified email or normalized phone (preventing alias evasion)
  const candidates = await db.all(
    `SELECT id, reference_number, customer_email, customer_phone, payment_status, order_status, created_at
     FROM orders
     WHERE (? != '' AND LOWER(TRIM(customer_email)) = ?)
        OR (? != '' AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(customer_phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', '') = ?)
     ORDER BY created_at ASC`,
    cleanEmail,
    cleanEmail,
    cleanPhone,
    cleanPhone
  );

  // Deduplicate by order id and keep strictly qualifying paid + completed orders
  const seenIds = new Set();
  const qualifyingOrders = [];
  for (const row of candidates) {
    if (seenIds.has(row.id)) continue;
    seenIds.add(row.id);
    if (isQualifyingOrderRow(row)) {
      qualifyingOrders.push(row);
    }
  }

  const qualifyingCount = qualifyingOrders.length;
  const customerKey = cleanEmail || `phone:${cleanPhone}`;

  // Determine active reward cycle:
  // 0..2 -> regular, 3..9 -> free_shipping, 10 -> loyalty_discount + free_shipping (if not already redeemed for milestone 10),
  // 11..12 -> new cycle regular, 13..19 -> new cycle free_shipping, 20 -> milestone 20 discount...
  const cycleMod = qualifyingCount % discAt;
  const current10Milestone = qualifyingCount >= discAt ? Math.floor(qualifyingCount / discAt) * discAt : 0;

  let milestone10Redeemed = false;
  if (current10Milestone >= discAt) {
    const redeemed = await db.get(
      `SELECT id FROM reward_transactions
       WHERE (customer_key = ? OR (? != '' AND LOWER(TRIM(customer_email)) = ?))
         AND reward_type = 'tier_10_discount'
         AND milestone_index = ?
         AND status = 'Applied'
       LIMIT 1`,
      customerKey,
      cleanEmail,
      cleanEmail,
      current10Milestone
    );
    milestone10Redeemed = Boolean(redeemed);
  }

  let rewardTier = 'regular';
  let freeShippingUnlocked = false;
  let loyaltyDiscountUnlocked = false;
  let ordersUntilFreeShipping = 0;
  let ordersUntilDiscount = 0;
  let statusLabel = '';
  let nextHintLabel = '';

  if (qualifyingCount >= discAt && cycleMod === 0 && !milestone10Redeemed) {
    // At exact 10, 20, 30... qualifying orders and not yet redeemed
    rewardTier = 'tier_10_bundle';
    freeShippingUnlocked = true;
    loyaltyDiscountUnlocked = true;
    statusLabel = 'Free Shipping + Loyalty Discount Applied';
    nextHintLabel = `${qualifyingCount} Qualifying Orders · Top Milestone Reward Active`;
  } else if (cycleMod >= freeAt) {
    // Orders 3..9 in any cycle (e.g. 3..9, 13..19...)
    rewardTier = 'free_shipping';
    freeShippingUnlocked = true;
    loyaltyDiscountUnlocked = false;
    ordersUntilDiscount = discAt - cycleMod;
    statusLabel = 'Free Shipping Unlocked';
    nextHintLabel =
      ordersUntilDiscount === 1
        ? '1 More Order to Unlock Free Shipping + Loyalty Discount'
        : `${ordersUntilDiscount} More Orders to Unlock Your Next Reward`;
  } else {
    // 0..2 or after redeeming milestone 10 (e.g. 11..12 or second checkout at 10 after redeeming)
    rewardTier = 'regular';
    freeShippingUnlocked = false;
    loyaltyDiscountUnlocked = false;
    ordersUntilFreeShipping = freeAt - cycleMod;
    ordersUntilDiscount = discAt - cycleMod;
    statusLabel = 'Regular Shipping';
    nextHintLabel =
      ordersUntilFreeShipping === 1
        ? '1 More Order to Unlock Free Shipping'
        : `${ordersUntilFreeShipping} More Orders to Unlock Free Shipping`;
  }

  return {
    identified: true,
    customerKey,
    qualifyingCount,
    cycleCount: cycleMod,
    current10Milestone,
    rewardTier,
    freeShippingUnlocked,
    loyaltyDiscountUnlocked,
    ordersUntilFreeShipping,
    ordersUntilDiscount,
    milestone10AlreadyRedeemed: milestone10Redeemed,
    statusLabel,
    nextHintLabel,
    discountConfig: {
      discountType: cfg.discountType === 'fixed' ? 'fixed' : 'percent',
      discountValue: Math.max(0, Number(cfg.discountValue || 0))
    },
    qualifyingOrderIds: qualifyingOrders.map((o) => o.id)
  };
}

/**
 * Computes destination-based shipping cost & reward deduction centrally.
 */
export async function calculateDestinationQuote({
  db,
  subtotal,
  countryCode,
  rewardConfig,
  shippingConfig,
  customerEmail,
  customerPhone,
  igFollowClaimed = false
}) {
  const cc = normalizeCountryCode(countryCode);
  const zone = classifyDestinationZone(cc);
  const shipCfg = { ...DEFAULT_SHIPPING_CONFIG, ...(shippingConfig || {}) };
  const rewards = await computeCustomerRewardStatus(db, rewardConfig, customerEmail, customerPhone);

  let shippingAvailable = false;
  let zoneConfig = null;
  let shippingError = '';
  let baseShippingFee = 0;

  if (!cc) {
    shippingAvailable = false;
    shippingError = 'Select or verify a delivery destination country to calculate shipping.';
  } else {
    zoneConfig = shipCfg[zone] || shipCfg.INTL;
    if (!zoneConfig || !zoneConfig.enabled || !Number.isFinite(Number(zoneConfig.rate))) {
      shippingAvailable = false;
      shippingError = `Shipping is currently unavailable for ${getCountryName(cc)}.`;
    } else {
      shippingAvailable = true;
      baseShippingFee = Math.max(0, Number(zoneConfig.rate));
    }
  }

  // Discount at 10-order milestone
  let loyaltyDiscountAmount = 0;
  let loyaltyDiscountLabel = '';
  if (rewards.loyaltyDiscountUnlocked && subtotal > 0) {
    const { discountType, discountValue } = rewards.discountConfig;
    if (discountType === 'percent') {
      loyaltyDiscountAmount = Math.round(subtotal * (discountValue / 100) * 100) / 100;
      loyaltyDiscountLabel = `Loyalty Discount (${discountValue}% off · ${rewards.qualifyingCount} Orders)`;
    } else {
      loyaltyDiscountAmount = Math.min(subtotal, Math.round(discountValue * 100) / 100);
      loyaltyDiscountLabel = `Loyalty Discount (${formatHkd(loyaltyDiscountAmount)} off · ${rewards.qualifyingCount} Orders)`;
    }
  }

  // Check 10% Instagram Follow discount (@tnf_hershechoco) — once per customer identity
  let igFollowAlreadyUsed = false;
  const cleanEmail = normalizeEmail(customerEmail);
  const cleanPhone = normalizePhone(customerPhone);
  if (igFollowClaimed && (cleanEmail || cleanPhone)) {
    const prevFollow = await db.get(
      `SELECT id FROM reward_transactions
       WHERE ((? != '' AND LOWER(TRIM(customer_email)) = ?)
          OR (? != '' AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(customer_phone, '+', ''), '-', ''), ' ', ''), '(', ''), ')', '') = ?))
         AND reward_type = 'ig_follow_10'
         AND status = 'Applied'
       LIMIT 1`,
      cleanEmail,
      cleanEmail,
      cleanPhone,
      cleanPhone
    );
    igFollowAlreadyUsed = Boolean(prevFollow);
  }

  let followDiscountAmount = 0;
  let followDiscountApplied = false;
  if (igFollowClaimed && !igFollowAlreadyUsed && subtotal > 0) {
    followDiscountAmount = Math.round(subtotal * 0.1 * 100) / 100;
  }

  let discountAmount = loyaltyDiscountAmount;
  let discountLabel = loyaltyDiscountLabel;
  if (followDiscountAmount > discountAmount) {
    discountAmount = followDiscountAmount;
    discountLabel = 'Instagram Follow Discount (10% off @tnf_hershechoco)';
    followDiscountApplied = true;
  }

  const afterDiscount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  // Free shipping applies strictly via 3+ / 10 qualifying order reward (if shipping zone is available)
  const shippingFee =
    !shippingAvailable
      ? 0
      : rewards.freeShippingUnlocked
        ? 0
        : baseShippingFee;

  const shippingSaved =
    shippingAvailable && rewards.freeShippingUnlocked ? baseShippingFee : 0;

  const total = Math.round((afterDiscount + shippingFee) * 100) / 100;

  return {
    currency: 'HKD',
    subtotal: Math.round(subtotal * 100) / 100,
    countryCode: cc,
    countryName: cc ? getCountryName(cc) : '',
    destinationZone: zone,
    codAllowed: cc === 'HK' && Boolean(shipCfg.HK?.codEnabled ?? true),
    shippingAvailable,
    shippingError,
    baseShippingFee,
    shippingFee,
    shippingSaved,
    discountAmount,
    discountLabel,
    followDiscountApplied,
    followDiscountAlreadyUsed: igFollowAlreadyUsed,
    total,
    rewards
  };
}

export function createTransactionId() {
  return crypto.randomUUID();
}
