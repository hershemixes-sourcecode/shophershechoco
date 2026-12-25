import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './env.js';
import { createDatabase } from './db.js';
import {
  DEFAULT_REWARD_CONFIG,
  DEFAULT_SHIPPING_CONFIG,
  DEFAULT_NO_RETURN_POLICY,
  SUPPORTED_COUNTRIES,
  formatHkd,
  normalizeEmail,
  normalizePhone,
  normalizeCountryCode,
  validateAddressPayload,
  searchAddressSuggestions,
  reverseGeocodeCoords,
  isQualifyingOrderRow,
  calculateDestinationQuote,
  createTransactionId
} from './checkoutEngine.js';

loadEnvFile();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let db;

const RAW_PORT = String(process.env.PORT || process.env.API_PORT || '3001').trim();
const IS_NUMERIC_PORT = /^\d+$/.test(RAW_PORT);
const PORT = IS_NUMERIC_PORT ? Number(RAW_PORT) : RAW_PORT;
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'hershe2026';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const PAYMONGO_SECRET_KEY = process.env.PAYMONGO_SECRET_KEY || '';

// Active admin tokens in memory (also survives quick reloads via HMAC signature)
const ADMIN_HMAC_SECRET =
  process.env.ADMIN_TOKEN_SECRET || 'thrifts-fits-hershe-local-secret-key';

function createAdminToken() {
  const exp = Date.now() + 1000 * 60 * 60 * 24;
  const payload = `admin:${exp}`;
  const sig = crypto
    .createHmac('sha256', ADMIN_HMAC_SECRET)
    .update(payload)
    .digest('hex');
  return `${payload}:${sig}`;
}

function verifyAdminToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  const parts = token.split(':');
  if (parts.length !== 3) return false;
  const [role, expStr, sig] = parts;
  if (role !== 'admin') return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = crypto
    .createHmac('sha256', ADMIN_HMAC_SECRET)
    .update(`${role}:${expStr}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

// ============================================================================
// SEEDING FROM EXISTING INVENTORY (SUPPORTS SQLITE & HOSTINGER MYSQL)
// ============================================================================

async function seedInitialData() {
  const catCount = (await db.get('SELECT COUNT(*) AS c FROM categories'))?.c || 0;
  if (catCount === 0) {
    const insertCatSql = `
      INSERT INTO categories (\`key\`, title, description, image, bg, full_bleed, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const seedCategories = [
      [
        'bowler',
        'Bowler Bags',
        'Architectural structured bowler silhouettes crafted with anatomical seam panelling.',
        '/images/hero-pink-bag.png',
        'linear-gradient(145deg, #f8dde4 0%, #efc4d0 100%)',
        0,
        1
      ],
      [
        'chrome',
        'Chrome Series',
        'Mirror-anodized gunmetal and brushed liquid-silver hardware statement pieces.',
        '/images/bag-black-chrome.png',
        'linear-gradient(145deg, #f2e2d4 0%, #e5cebc 100%)',
        0,
        2
      ],
      [
        'pouches',
        'Mini Pouches',
        'Metallic micro-pleated evening pouches finished with sculptural organza closures.',
        '/images/editorial-twin-bags.jpg',
        'linear-gradient(145deg, #fbdbe6 0%, #f4c3d4 100%)',
        1,
        3
      ],
      [
        'dome',
        'Dome & Tote',
        'Soft pastel calfskin dome bags engineered for effortless everyday carry.',
        '/images/bag-pastel-pink.png',
        'linear-gradient(145deg, #f3eae3 0%, #e7d9ce 100%)',
        0,
        4
      ],
      [
        'archive',
        'Atelier Archive',
        'Limited-edition pearlized and iridescent colorways from our studio archive.',
        '/images/bag-lilac-mist.png',
        'linear-gradient(145deg, #f9e1eb 0%, #edd0e5 100%)',
        0,
        5
      ]
    ];

    for (const c of seedCategories) await db.run(insertCatSql, ...c);
  }

  const prodCount = (await db.get('SELECT COUNT(*) AS c FROM products'))?.c || 0;
  if (prodCount === 0) {
    const now = new Date().toISOString();
    const insertProdSql = `
      INSERT INTO products (
        id, slug, name, full_name, category_key, collection, price, compare_at_price,
        stock, variations_json, images_json, badge, badge_tag, is_featured, is_new_arrival,
        is_archived, rating, reviews_count, material, dimensions, description,
        shipping_info, card_gradient, full_bleed, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `;

    const seedProducts = [
      {
        id: 'hero-signature',
        slug: 'sculpted-blush-bowler',
        name: 'Sculpted Blush Bowler',
        fullName: 'Sculpted Blush Bowler',
        categoryKey: 'bowler',
        collection: 'Signature Edition',
        price: 1480,
        compareAtPrice: null,
        stock: 14,
        variations: [
          {
            id: 'blush-satin',
            name: 'Satin Blush',
            colorHex: '#E5B0BC',
            stock: 9,
            image: '/images/hero-pink-bag.png'
          },
          {
            id: 'iris-mist',
            name: 'Iris Mist',
            colorHex: '#CBB8EA',
            stock: 5,
            image: '/images/bag-lilac-mist.png'
          }
        ],
        images: [
          '/images/hero-pink-bag.png',
          '/images/bag-lilac-mist.png',
          '/images/bag-pastel-pink.png'
        ],
        badge: 'Iterate',
        badgeTag: 'NEW',
        isFeatured: 1,
        isNewArrival: 1,
        rating: 5.0,
        reviews: 128,
        material: 'Full-grain Italian calfskin in Satin Blush & Gloss Rose',
        dimensions: '32 cm × 21 cm × 14 cm',
        description:
          'Each Hershe brand product is the perfect combination of research and refinement. Engineered with anatomical seam panelling, softly structured gussets, and seamless integrated twin handles.',
        shippingInfo:
          'Complimentary insured express delivery on orders over $2,000. Dispatched within 1–2 business days in protective dust bag packaging.',
        cardGradient:
          'radial-gradient(circle at 50% 35%, #fff6f8 0%, #f5d8e2 58%, #e9c3d4 100%)',
        fullBleed: 0
      },
      {
        id: 'wireframes-chrome',
        slug: 'wireframes-chrome-bowler',
        name: 'Wireframes',
        fullName: 'Wireframes Chrome Bowler',
        categoryKey: 'chrome',
        collection: 'New Arrivals',
        price: 1650,
        compareAtPrice: 1820,
        stock: 8,
        variations: [
          {
            id: 'gunmetal-chrome',
            name: 'Gunmetal & Mirror Silver',
            colorHex: '#595D64',
            stock: 8,
            image: '/images/bag-black-chrome.png'
          }
        ],
        images: ['/images/bag-black-chrome.png', '/images/bag-white-silver.png'],
        badge: 'Iterate',
        badgeTag: 'BESTSELLER',
        isFeatured: 1,
        isNewArrival: 1,
        rating: 5.0,
        reviews: 96,
        material: 'Mirror-anodized gunmetal shell with brushed chrome inlay',
        dimensions: '30 cm × 20 cm × 13 cm',
        description:
          'Architectural study in reflective contrast. Sculpted dark chrome housing paired with precision-milled silver hardware rings and structured twin handles.',
        shippingInfo:
          'Ships in a custom velvet-lined rigid presentation case within 1–2 business days.',
        cardGradient:
          'radial-gradient(circle at 50% 35%, #f5f6f8 0%, #dfe2ea 60%, #cfd4e0 100%)',
        fullBleed: 0
      },
      {
        id: 'prototypes-white',
        slug: 'prototypes-pearl-bag',
        name: 'Prototypes',
        fullName: 'Prototypes Pearl Bag',
        categoryKey: 'archive',
        collection: "Bloggers' Choice",
        price: 1520,
        compareAtPrice: null,
        stock: 11,
        variations: [
          {
            id: 'pearl-ice',
            name: 'Pearl White & Ice Silver',
            colorHex: '#E5E8EE',
            stock: 7,
            image: '/images/bag-white-silver.png'
          },
          {
            id: 'pearl-blush',
            name: 'Soft Blush Edition',
            colorHex: '#ECC0C9',
            stock: 4,
            image: '/images/hero-pink-bag.png'
          }
        ],
        images: ['/images/bag-white-silver.png', '/images/hero-pink-bag.png'],
        badge: 'Iterate',
        badgeTag: null,
        isFeatured: 1,
        isNewArrival: 1,
        rating: 4.9,
        reviews: 74,
        material: 'Pearlized ice-white nappa leather with raised tonal piping',
        dimensions: '33 cm × 20 cm × 14 cm',
        description:
          'Pure sculptural form explored through layered contour seams in luminous pearl-white calfskin, balanced for effortless daily carry.',
        shippingInfo:
          'Dispatched within 1–2 business days with authenticity card and care cloth.',
        cardGradient:
          'radial-gradient(circle at 50% 35%, #faf8ff 0%, #e7e1f7 58%, #d8d2f2 100%)',
        fullBleed: 0
      },
      {
        id: 'handoff-pink',
        slug: 'handoff-pastel-dome',
        name: 'Handoff',
        fullName: 'Handoff Pastel Dome',
        categoryKey: 'dome',
        collection: 'Bestsellers',
        price: 1440,
        compareAtPrice: null,
        stock: 15,
        variations: [
          {
            id: 'pastel-rose',
            name: 'Pastel Rose',
            colorHex: '#F2BAC6',
            stock: 10,
            image: '/images/bag-pastel-pink.png'
          },
          {
            id: 'satin-blush',
            name: 'Satin Blush',
            colorHex: '#E4AEB9',
            stock: 5,
            image: '/images/hero-pink-bag.png'
          }
        ],
        images: ['/images/bag-pastel-pink.png', '/images/hero-pink-bag.png'],
        badge: 'Iterate',
        badgeTag: 'NEW',
        isFeatured: 1,
        isNewArrival: 1,
        rating: 5.0,
        reviews: 88,
        material: 'Soft pastel rose calfskin with contrast gusset zip channel',
        dimensions: '31 cm × 19 cm × 15 cm',
        description:
          'Refined dome silhouette wrapped in petal-seamed pastel leather with a full-perimeter contrast zipper gusset and arched leather handles.',
        shippingInfo:
          'Standard and express nationwide delivery available. Includes protective dust cover.',
        cardGradient:
          'radial-gradient(circle at 50% 35%, #fff5f2 0%, #f6dcd6 58%, #ecc5c0 100%)',
        fullBleed: 0
      },
      {
        id: 'lilac-mist-bowler',
        slug: 'iris-mist-sculpted-bag',
        name: 'Iris Mist Bowler',
        fullName: 'Iris Mist Sculpted Bag',
        categoryKey: 'archive',
        collection: 'Atelier Colorway',
        price: 1540,
        compareAtPrice: null,
        stock: 6,
        variations: [
          {
            id: 'iris-lavender',
            name: 'Iridescent Lavender',
            colorHex: '#C7B4E6',
            stock: 6,
            image: '/images/bag-lilac-mist.png'
          }
        ],
        images: ['/images/bag-lilac-mist.png', '/images/hero-pink-bag.png'],
        badge: 'Iterate',
        badgeTag: 'NEW',
        isFeatured: 1,
        isNewArrival: 1,
        rating: 5.0,
        reviews: 110,
        material: 'Iridescent lavender-mist Italian calfskin with anatomical panelling',
        dimensions: '32 cm × 21 cm × 14 cm',
        description:
          'Limited pastel-iris colorway of our signature sculpted bowler, uniting soft architectural geometry with featherlight balance.',
        shippingInfo:
          'Limited atelier stock. Ships within 1–2 business days with numbered edition card.',
        cardGradient:
          'radial-gradient(circle at 50% 35%, #f9f6ff 0%, #e4dcf8 58%, #d4caec 100%)',
        fullBleed: 0
      },
      {
        id: 'plisse-mini-duo',
        slug: 'plisse-metallic-mini-pouches',
        name: 'Plissé Mini Pouches',
        fullName: 'Plissé Metallic Duo',
        categoryKey: 'pouches',
        collection: 'Capsule Edition',
        price: 1180,
        compareAtPrice: 1320,
        stock: 9,
        variations: [
          {
            id: 'metallic-rose-duo',
            name: 'Metallic Rose & Organza White',
            colorHex: '#D87F99',
            stock: 9,
            image: '/images/editorial-twin-bags.jpg'
          }
        ],
        images: ['/images/editorial-twin-bags.jpg', '/images/editorial-pink-spring.jpg'],
        badge: 'Capsule',
        badgeTag: 'BESTSELLER',
        isFeatured: 1,
        isNewArrival: 0,
        rating: 4.9,
        reviews: 64,
        material: 'Metallic rose-pink pleated calfskin with ruffled silk organza crown',
        dimensions: '18 cm × 16 cm × 10 cm',
        description:
          'Sculptural evening pouch duo pairing high-shine micro-pleated rose leather with ethereal white organza drawstring closures.',
        shippingInfo:
          'Presented in a signature blush keepsake box. Ships within 1–2 business days.',
        cardGradient:
          'radial-gradient(circle at 50% 40%, #f2e4ec 0%, #dec7d4 100%)',
        fullBleed: 1
      }
    ];

    for (const p of seedProducts) {
      await db.run(
        insertProdSql,
        p.id,
        p.slug,
        p.name,
        p.fullName,
        p.categoryKey,
        p.collection,
        p.price,
        p.compareAtPrice,
        p.stock,
        JSON.stringify(p.variations),
        JSON.stringify(p.images),
        p.badge,
        p.badgeTag,
        p.isFeatured,
        p.isNewArrival,
        0,
        p.rating,
        p.reviews,
        p.material,
        p.dimensions,
        p.description,
        p.shippingInfo,
        p.cardGradient,
        p.fullBleed,
        now,
        now
      );
    }
  }

  const promoCount = (await db.get('SELECT COUNT(*) AS c FROM promotions'))?.c || 0;
  if (promoCount === 0) {
    await db.run(
      `INSERT INTO promotions (id, code, title, description, discount_type, discount_value, min_spend, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'promo-welcome',
      'HERSHE10',
      'New Season Atelier Privilege',
      'Enjoy 10% off orders of $1,200+ with code HERSHE10, plus complimentary shipping over $2,000.',
      'percent',
      10,
      1200,
      1,
      new Date().toISOString()
    );
  }

  const settingsCount = (await db.get('SELECT COUNT(*) AS c FROM store_settings'))?.c || 0;
  if (settingsCount === 0) {
    const insertSettingSql = 'INSERT INTO store_settings (`key`, value_json) VALUES (?, ?)';

    await db.run(
      insertSettingSql,
      'store_info',
      JSON.stringify({
        storeName: 'Thrifts & Fits by Hershe',
        shortName: 'Hershe',
        tagline: 'Soft Luxury · Sculptural Modern Craft',
        heroKickerLight: 'Our process.',
        heroKickerBold: 'What we create.',
        heroDescription:
          'Each Hershe brand product is the perfect combination of research and refinement.',
        aboutStory:
          'Our team is passionate about user experience and innovation, and we bring that passion to life in every product we design. We love experimenting with modern tools, technologies, and aesthetics to create pieces that not only meet your daily needs, but also inspire new possibilities.',
        aboutPhilosophy:
          'Together we explore the future of fashion and functionality, curating and crafting sculptural silhouettes that become your faithful companions in the fast-paced rhythm of modern life. From structured blush calfskin bowlers to mirror-chrome statement editions, every piece balances tactile softness with architectural poise.',
        shippingFlatFee: 25,
        freeShippingThreshold: 2000,
        contactEmail: 'aeloveu1994@gmail.com',
        contactPhone: '+852 97664217',
        whatsappUrl: 'https://wa.me/85297664217',
        telegramHandle: '@hershe_choco',
        telegramUrl: 'https://t.me/hershe_choco',
        facebookUrl: 'https://www.facebook.com/share/18eHLu4xwj/?mibextid=wwXIfr',
        instagramUrl: 'https://www.instagram.com/tnf_hershechoco/',
        faqs: [
          {
            q: 'How can I track my Thrifts & Fits by Hershe order?',
            a: 'Use the Track Order page in the navigation or footer with your unique Order Reference Number (e.g., TFH-...) and the email address used at checkout.'
          },
          {
            q: 'Which payment methods do you accept?',
            a: 'Based in Hong Kong, we accept HSBC FPS Bank Transfer QR Code (HKD Main Method), Alipay / FPS (+852 97664217), Mastercard / UnionPay, and Cash on Delivery (COD).'
          },
          {
            q: 'How long does shipping take?',
            a: 'Orders are prepared within 1 to 2 business days after confirmation. Standard delivery takes 2 to 5 business days depending on your city or province.'
          },
          {
            q: 'Can I request an exchange or return?',
            a: 'Unused items in original packaging with tags intact may be requested for return or exchange within 7 days of delivery.'
          }
        ],
        policies: {
          shipping:
            'Orders are processed within 1 to 2 business days from Hong Kong. Free shipping unlocks automatically after 3 qualifying completed orders.',
          returns:
            'Eligible items in unworn, original condition with dust bag and tags may be returned within 7 days of receipt. Contact customer support with your order reference to initiate a return.',
          privacy:
            'Customer contact and delivery details are collected strictly to fulfill orders, verify payments, and provide order status updates. We never sell personal data.',
          terms:
            'All product quantities are subject to live stock availability. Manual transfer orders are reserved upon checkout and confirmed once payment reference verification is completed.'
        }
      })
    );

    await db.run(
      insertSettingSql,
      'payment_methods',
      JSON.stringify({
        fps_qr: {
          enabled: true,
          isMain: true,
          label: 'Bank Transfer QR Code',
          providerName: 'HSBC',
          accountName: 'Thrifts & Fits by Hershe',
          merchantLocation: 'Hong Kong',
          accountNumber: '+852 97664217',
          currency: 'HKD',
          qrImage: '/images/fps-hk-qr.jpg',
          requiresReference: true,
          instructions:
            'Scan the HSBC QR code using your supported banking application or transfer the exact amount through FPS. After completing your payment, enter your transaction reference number below.'
        },
        alipay_fps: {
          enabled: true,
          label: 'Alipay',
          providerName: 'Alipay',
          accountName: 'Thrifts & Fits by Hershe',
          merchantLocation: 'Hong Kong',
          accountNumber: '+852 97664217',
          currency: 'HKD',
          requiresReference: true,
          instructions:
            'Send your exact HKD payment via Alipay or FPS to +852 97664217, then enter your Alipay transaction reference ID below for verification.'
        },
        mastercard: {
          enabled: true,
          label: 'Mastercard',
          providerName: 'Mastercard',
          accountName: 'Thrifts & Fits by Hershe',
          merchantLocation: 'Hong Kong',
          currency: 'HKD',
          requiresCardForm: true,
          requiresReference: false,
          isGateway: true,
          instructions:
            'Enter your Mastercard details below. Card details are validated securely and never stored in our application database.'
        },
        unionpay: {
          enabled: true,
          label: 'UnionPay',
          providerName: 'UnionPay',
          accountName: 'Thrifts & Fits by Hershe',
          merchantLocation: 'Hong Kong',
          currency: 'HKD',
          requiresReference: false,
          isGateway: true,
          instructions:
            'Proceed with UnionPay in HKD through our configured Hong Kong gateway or concierge verification (+852 97664217).'
        },
        cod: {
          enabled: true,
          label: 'Cash on Delivery',
          requiresReference: false,
          instructions:
            'Pay in cash in HKD directly upon delivery or Hong Kong meetup. Keep your contact number reachable for coordination.'
        }
      })
    );
  } else {
    try {
      const row = await db.get('SELECT value_json FROM store_settings WHERE `key` = ?', 'store_info');
      if (row?.value_json) {
        const parsedStore = JSON.parse(row.value_json);
        let storeDirty = false;
        if (
          parsedStore.contactEmail === 'concierge@thriftsandfitsbyhershe.com' ||
          !parsedStore.contactPhone ||
          !parsedStore.telegramHandle ||
          !parsedStore.facebookUrl ||
          String(parsedStore.instagramUrl || '').includes('_annefit_x') ||
          String(parsedStore.instagramUrl || '').includes('hershechoco.tnf')
        ) {
          parsedStore.contactEmail = 'aeloveu1994@gmail.com';
          parsedStore.contactPhone = '+852 97664217';
          parsedStore.whatsappUrl = 'https://wa.me/85297664217';
          parsedStore.telegramHandle = '@hershe_choco';
          parsedStore.telegramUrl = 'https://t.me/hershe_choco';
          parsedStore.facebookUrl = 'https://www.facebook.com/share/18eHLu4xwj/?mibextid=wwXIfr';
          parsedStore.instagramUrl = 'https://www.instagram.com/tnf_hershechoco/';
          delete parsedStore.tiktokUrl;
          storeDirty = true;
        }
        if (Array.isArray(parsedStore.faqs)) {
          parsedStore.faqs = parsedStore.faqs.map((faq) => {
            if (faq.q === 'Which payment methods do you accept?' && /GCash|BPI|HSBC FPS Bank Transfer QR Code/i.test(faq.a || '')) {
              storeDirty = true;
              return {
                ...faq,
                a: 'Based in Hong Kong, all transactions are processed in HKD. We accept Bank Transfer QR Code via HSBC FPS, Alipay, Mastercard, UnionPay, and Hong Kong Cash on Delivery.'
              };
            }
            if (/exchange or return/i.test(faq.q || '') || /7 days/i.test(faq.a || '')) {
              storeDirty = true;
              return {
                q: 'What is your refund and return policy?',
                a: DEFAULT_NO_RETURN_POLICY
              };
            }
            return faq;
          });
        }
        if (parsedStore.policies) {
          if (/7 days|may be returned/i.test(parsedStore.policies.returns || '')) {
            parsedStore.policies.returns = DEFAULT_NO_RETURN_POLICY;
            storeDirty = true;
          }
          if (/\$2,000|nationwide/i.test(parsedStore.policies.shipping || '')) {
            parsedStore.policies.shipping =
              'Orders are dispatched from Hong Kong in 1 to 2 business days. Standard shipping rates are HK$25.00 within Hong Kong, HK$45.00 to the Philippines, and HK$95.00 to international destinations. Free shipping unlocks automatically at 3 completed paid orders.';
            storeDirty = true;
          }
        }
        if (storeDirty) {
          await db.run(
            'UPDATE store_settings SET value_json = ? WHERE `key` = ?',
            JSON.stringify(parsedStore),
            'store_info'
          );
        }
      }
    } catch {
      // Ignore store_info migration if unreadable
    }

    try {
      const pmRow = await db.get(
        'SELECT value_json FROM store_settings WHERE `key` = ?',
        'payment_methods'
      );
      if (pmRow?.value_json) {
        const parsedPm = JSON.parse(pmRow.value_json);
        if (!parsedPm.fps_qr || parsedPm.gcash || parsedPm.mastercard_unionpay || parsedPm.fps_qr?.label?.includes('FPS')) {
          const upgradedPm = {
            fps_qr: {
              enabled: parsedPm.fps_qr?.enabled ?? true,
              isMain: true,
              label: 'Bank Transfer QR Code',
              providerName: 'HSBC',
              accountName: 'Thrifts & Fits by Hershe',
              merchantLocation: 'Hong Kong',
              accountNumber: '+852 97664217',
              currency: 'HKD',
              qrImage: '/images/fps-hk-qr.jpg',
              requiresReference: true,
              instructions:
                'Scan the HSBC QR code using your supported banking application or transfer the exact amount through FPS. After completing your payment, enter your transaction reference number below.'
            },
            alipay_fps: {
              enabled: parsedPm.alipay_fps?.enabled ?? true,
              label: 'Alipay',
              providerName: 'Alipay',
              accountName: 'Thrifts & Fits by Hershe',
              merchantLocation: 'Hong Kong',
              accountNumber: '+852 97664217',
              currency: 'HKD',
              requiresReference: true,
              instructions:
                'Send your exact HKD payment via Alipay or FPS to +852 97664217, then enter your Alipay transaction reference ID below for verification.'
            },
            mastercard: {
              enabled: true,
              label: 'Mastercard',
              providerName: 'Mastercard',
              accountName: 'Thrifts & Fits by Hershe',
              merchantLocation: 'Hong Kong',
              currency: 'HKD',
              requiresCardForm: true,
              requiresReference: false,
              isGateway: true,
              instructions:
                'Enter your Mastercard details below. Card details are validated securely and never stored in our application database.'
            },
            unionpay: {
              enabled: true,
              label: 'UnionPay',
              providerName: 'UnionPay',
              accountName: 'Thrifts & Fits by Hershe',
              merchantLocation: 'Hong Kong',
              currency: 'HKD',
              requiresReference: false,
              isGateway: true,
              instructions:
                'Proceed with UnionPay in HKD through our configured Hong Kong gateway or concierge verification (+852 97664217).'
            },
            cod: {
              enabled: parsedPm.cod?.enabled ?? true,
              label: 'Cash on Delivery',
              requiresReference: false,
              instructions:
                'Pay in cash in HKD directly upon delivery or Hong Kong meetup. Keep your contact number reachable for coordination.'
            }
          };
          await db.run(
            'UPDATE store_settings SET value_json = ? WHERE `key` = ?',
            JSON.stringify(upgradedPm),
            'payment_methods'
          );
        }
      }
    } catch {
      // Ignore payment_methods migration if unreadable
    }
  }

  try {
    await db.run(
      `UPDATE products
       SET shipping_info = 'Dispatched from Hong Kong within 1 to 2 business days in protective dust bag packaging. Free shipping unlocks automatically after 3 qualifying completed orders.'
       WHERE shipping_info LIKE '%$2,000%'`
    );
  } catch {
    // Ignore product shipping text migration
  }

  if (!(await db.get('SELECT 1 FROM store_settings WHERE `key` = ?', 'reward_config'))) {
    await db.run(
      'INSERT INTO store_settings (`key`, value_json) VALUES (?, ?)',
      'reward_config',
      JSON.stringify(DEFAULT_REWARD_CONFIG)
    );
  }
  if (!(await db.get('SELECT 1 FROM store_settings WHERE `key` = ?', 'shipping_config'))) {
    await db.run(
      'INSERT INTO store_settings (`key`, value_json) VALUES (?, ?)',
      'shipping_config',
      JSON.stringify(DEFAULT_SHIPPING_CONFIG)
    );
  }

  if (!(await db.get('SELECT 1 FROM categories WHERE `key` = ?', 'gym-wear'))) {
    await db.run(
      `INSERT INTO categories (\`key\`, title, description, image, bg, full_bleed, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      'gym-wear',
      'Gym Wear',
      'Athletic fashion built around self-love, discipline, mental well-being, and confident movement.',
      '/images/gym-pink-floor.jpg',
      'linear-gradient(145deg, #fbeaf0 0%, #f3dbe4 100%)',
      1,
      6
    );
  }

  const gymCount =
    (await db.get("SELECT COUNT(*) AS c FROM products WHERE category_key = 'gym-wear'"))?.c || 0;
  if (gymCount === 0) {
    const now = new Date().toISOString();
    const insertGymProdSql = `
      INSERT INTO products (
        id, slug, name, full_name, category_key, collection, price, compare_at_price,
        stock, variations_json, images_json, badge, badge_tag, is_featured, is_new_arrival,
        is_archived, rating, reviews_count, material, dimensions, description,
        shipping_info, card_gradient, full_bleed, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `;

    const gymPlaceholders = [
      {
        id: 'gym-wear-sculpted-set',
        slug: 'gym-wear-sculpted-set-placeholder',
        name: 'Sculpted Blush Set',
        fullName: 'Gym Wear Sculpted Blush Set (Editable Placeholder)',
        categoryKey: 'gym-wear',
        collection: 'Gym Wear',
        price: 480,
        compareAtPrice: null,
        stock: 10,
        variations: [
          {
            id: 'studio-blush',
            name: 'Studio Blush',
            colorHex: '#E8B7C4',
            stock: 6,
            image: '/images/gym-pink-reach.jpg'
          },
          {
            id: 'soft-rose',
            name: 'Soft Rose',
            colorHex: '#F3CED8',
            stock: 4,
            image: '/images/gym-pink-floor.jpg'
          }
        ],
        images: ['/images/gym-pink-reach.jpg', '/images/gym-pink-floor.jpg'],
        badge: 'Gym Wear',
        badgeTag: 'EDITABLE PLACEHOLDER',
        isFeatured: 1,
        isNewArrival: 1,
        rating: 5,
        reviews: 0,
        material: 'Editable placeholder: update fabric composition in Store Admin',
        dimensions: 'Sizes XS, S, M, L (configurable in Store Admin)',
        description:
          'Editable Gym Wear collection placeholder. Update the product title, HKD price, fabric details, available sizes, colors, and inventory directly in Store Admin.',
        shippingInfo:
          'Dispatched from Hong Kong within 1 to 2 business days. Shares the unified checkout, HKD shipping rates, and 3-order / 10-order loyalty rewards.',
        cardGradient: 'linear-gradient(145deg, #fdf3f6 0%, #f5dde5 100%)',
        fullBleed: 1
      },
      {
        id: 'gym-wear-movement-layer',
        slug: 'gym-wear-movement-layer-placeholder',
        name: 'Strappy Movement Set',
        fullName: 'Gym Wear Strappy Movement Set (Editable Placeholder)',
        categoryKey: 'gym-wear',
        collection: 'Gym Wear',
        price: 560,
        compareAtPrice: null,
        stock: 10,
        variations: [
          {
            id: 'petal-pink',
            name: 'Petal Pink',
            colorHex: '#EFBFD0',
            stock: 6,
            image: '/images/gym-pink-stretch.jpg'
          },
          {
            id: 'training-rose',
            name: 'Training Rose',
            colorHex: '#E5B2C2',
            stock: 4,
            image: '/images/gym-pink-training.jpg'
          },
          {
            id: 'daily-blush',
            name: 'Daily Blush',
            colorHex: '#F0C7D6',
            stock: 4,
            image: '/images/gym-pink-wellness.jpg'
          }
        ],
        images: [
          '/images/gym-pink-stretch.jpg',
          '/images/gym-pink-training.jpg',
          '/images/gym-pink-wellness.jpg'
        ],
        badge: 'Gym Wear',
        badgeTag: 'EDITABLE PLACEHOLDER',
        isFeatured: 0,
        isNewArrival: 1,
        rating: 5,
        reviews: 0,
        material: 'Editable placeholder: update fabric composition in Store Admin',
        dimensions: 'Sizes XS, S, M, L (configurable in Store Admin)',
        description:
          'Editable Gym Wear collection placeholder. Customize product specifications, pricing, colors, and stock count from Store Admin without code changes.',
        shippingInfo:
          'Dispatched from Hong Kong within 1 to 2 business days. Shares the unified checkout, HKD shipping rates, and 3-order / 10-order loyalty rewards.',
        cardGradient: 'linear-gradient(145deg, #fbf0f4 0%, #f1d9e2 100%)',
        fullBleed: 1
      }
    ];

    for (const p of gymPlaceholders) {
      await db.run(
        insertGymProdSql,
        p.id,
        p.slug,
        p.name,
        p.fullName,
        p.categoryKey,
        p.collection,
        p.price,
        p.compareAtPrice,
        p.stock,
        JSON.stringify(p.variations),
        JSON.stringify(p.images),
        p.badge,
        p.badgeTag,
        p.isFeatured,
        p.isNewArrival,
        0,
        p.rating,
        p.reviews,
        p.material,
        p.dimensions,
        p.description,
        p.shippingInfo,
        p.cardGradient,
        p.fullBleed,
        now,
        now
      );
    }
  } else {
    try {
      await db.run(
        `UPDATE categories SET image = '/images/gym-pink-floor.jpg'
         WHERE \`key\` = 'gym-wear' AND image = '/images/gym-product-set.jpg'`
      );

      const p1 = await db.get('SELECT images_json FROM products WHERE id = ?', 'gym-wear-sculpted-set');
      if (p1 && String(p1.images_json || '').includes('gym-product-set.jpg')) {
        await db.run(
          `UPDATE products
           SET name = 'Sculpted Blush Set',
               full_name = 'Gym Wear Sculpted Blush Set (Editable Placeholder)',
               variations_json = ?,
               images_json = ?
           WHERE id = 'gym-wear-sculpted-set'`,
          JSON.stringify([
            { id: 'studio-blush', name: 'Studio Blush', colorHex: '#E8B7C4', stock: 6, image: '/images/gym-pink-reach.jpg' },
            { id: 'soft-rose', name: 'Soft Rose', colorHex: '#F3CED8', stock: 4, image: '/images/gym-pink-floor.jpg' }
          ]),
          JSON.stringify(['/images/gym-pink-reach.jpg', '/images/gym-pink-floor.jpg'])
        );
      }

      const p2 = await db.get('SELECT images_json FROM products WHERE id = ?', 'gym-wear-movement-layer');
      if (p2 && String(p2.images_json || '').includes('gym-editorial-journey.jpg')) {
        await db.run(
          `UPDATE products
           SET name = 'Strappy Movement Set',
               full_name = 'Gym Wear Strappy Movement Set (Editable Placeholder)',
               variations_json = ?,
               images_json = ?
           WHERE id = 'gym-wear-movement-layer'`,
          JSON.stringify([
            { id: 'petal-pink', name: 'Petal Pink', colorHex: '#EFBFD0', stock: 6, image: '/images/gym-pink-stretch.jpg' },
            { id: 'training-rose', name: 'Training Rose', colorHex: '#E5B2C2', stock: 4, image: '/images/gym-pink-training.jpg' },
            { id: 'daily-blush', name: 'Daily Blush', colorHex: '#F0C7D6', stock: 4, image: '/images/gym-pink-wellness.jpg' }
          ]),
          JSON.stringify(['/images/gym-pink-stretch.jpg', '/images/gym-pink-training.jpg', '/images/gym-pink-wellness.jpg'])
        );
      }
    } catch {
      // Ignore sync errors
    }
  }
}

let dbReadyError = null;
const dbReady = (async () => {
  db = await createDatabase();
  await seedInitialData();
  return db;
})().catch((err) => {
  dbReadyError = err;
  console.error('Database startup failed:', err);
  throw err;
});

// ============================================================================
// HELPERS & SERIALIZERS
// ============================================================================

async function getSetting(key, fallback = {}) {
  const row = await db.get('SELECT value_json FROM store_settings WHERE `key` = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return fallback;
  }
}

async function setSetting(key, value) {
  await db.upsertSetting(key, value);
}

function formatProductRow(row) {
  if (!row) return null;
  let variations = [];
  let images = [];
  try {
    variations = JSON.parse(row.variations_json || '[]');
  } catch {
    variations = [];
  }
  try {
    images = JSON.parse(row.images_json || '[]');
  } catch {
    images = [];
  }
  const computedStock =
    variations.length > 0
      ? variations.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0)
      : Math.max(0, Number(row.stock || 0));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    fullName: row.full_name,
    categoryKey: row.category_key,
    collection: row.collection,
    subtitle: '2026',
    year: '2026',
    priceNumber: Number(row.price),
    price: formatHkd(row.price),
    currency: 'HKD',
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : null,
    stock: computedStock,
    variations,
    images: images.length > 0 ? images : ['/images/hero-pink-bag.png'],
    image: images[0] || '/images/hero-pink-bag.png',
    badge: row.badge || 'Iterate',
    badgeTag: row.badge_tag || null,
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isArchived: Boolean(row.is_archived),
    rating: Number(row.rating || 5),
    reviews: Number(row.reviews_count || 0),
    material: row.material,
    dimensions: row.dimensions,
    description: row.description,
    shippingInfo: row.shipping_info,
    cardGradient:
      row.card_gradient ||
      'radial-gradient(circle at 50% 35%, #fff6f8 0%, #f5d8e2 58%, #e9c3d4 100%)',
    fullBleed: Boolean(row.full_bleed),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function formatCategoryRow(row) {
  return {
    key: row.key,
    title: row.title,
    description: row.description,
    image: row.image,
    bg: row.bg,
    fullBleed: Boolean(row.full_bleed),
    sortOrder: Number(row.sort_order || 0)
  };
}

function formatOrderRow(row) {
  if (!row) return null;
  let items = [];
  try {
    items = JSON.parse(row.items_json || '[]');
  } catch {
    items = [];
  }
  let validatedAddress = {};
  try {
    validatedAddress = JSON.parse(row.validated_address_json || '{}');
  } catch {
    validatedAddress = {};
  }
  return {
    id: row.id,
    referenceNumber: row.reference_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    addressStreet: row.address_street,
    addressCity: row.address_city,
    addressProvince: row.address_province,
    addressPostal: row.address_postal,
    countryCode: row.country_code || validatedAddress.countryCode || '',
    destinationZone: row.destination_zone || validatedAddress.destinationZone || '',
    validatedAddress,
    orderNotes: row.order_notes,
    items,
    subtotal: Number(row.subtotal),
    discountCode: row.discount_code,
    discountAmount: Number(row.discount_amount || 0),
    shippingFee: Number(row.shipping_fee || 0),
    total: Number(row.total),
    rewardTier: row.reward_tier || 'regular',
    rewardSummary: row.reward_summary || '',
    qualifyingOrdersAtCheckout: Number(row.qualifying_orders_at_checkout || 0),
    currency: row.currency || 'HKD',
    policyAccepted: Boolean(row.policy_accepted),
    paymentMethodKey: row.payment_method_key || '',
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    paymentProofImage: row.payment_proof_image || '',
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function getPublicPaymentMethods(countryCode = '') {
  const configured = await getSetting('payment_methods', {});
  const shippingCfg = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);
  const cc = normalizeCountryCode(countryCode);
  const allowCod = cc === 'HK' && Boolean(shippingCfg.HK?.codEnabled ?? true);
  const list = [];
  for (const [key, cfg] of Object.entries(configured)) {
    if (!cfg || !cfg.enabled) continue;
    // STRICT RULE: Cash on Delivery (COD) is NEVER available outside HK (or when destination country is unverified)
    if (key === 'cod' && !allowCod) continue;
    list.push({
      key,
      label: cfg.label,
      providerName: cfg.providerName || '',
      isMain: Boolean(cfg.isMain),
      currency: cfg.currency || 'HKD',
      merchantLocation: cfg.merchantLocation || 'Hong Kong',
      qrImage: cfg.qrImage || '',
      accountName: cfg.accountName || '',
      accountNumber: cfg.accountNumber || '',
      requiresReference: Boolean(cfg.requiresReference),
      requiresCardForm: Boolean(cfg.requiresCardForm),
      isGateway: Boolean(cfg.isGateway),
      gatewayReady:
        key === 'mastercard' || key === 'unionpay'
          ? Boolean(STRIPE_SECRET_KEY)
          : key === 'paymongo'
            ? Boolean(PAYMONGO_SECRET_KEY)
            : true,
      instructions: cfg.instructions || ''
    });
  }
  return list;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateOrderRef() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TFH-${y}${m}${d}-${rand}`;
}

// ============================================================================
// HTTP ROUTER
// ============================================================================

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    if (pathname.startsWith('/api/')) {
      if (dbReadyError) {
        sendJson(res, 500, { error: dbReadyError.message || 'Database initialization failed' });
        return;
      }
      await dbReady;
    }

    // Serve uploaded files directly if requested on backend port
    if (method === 'GET' && pathname.startsWith('/uploads/')) {
      const safeName = path.basename(pathname);
      const filePath = path.join(UPLOADS_DIR, safeName);
      if (fs.existsSync(filePath)) {
        const ext = path.extname(safeName).toLowerCase();
        const mime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
        res.writeHead(200, { 'Content-Type': mime });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
      sendJson(res, 404, { error: 'File not found' });
      return;
    }

    // Health check endpoint (useful for Hostinger / deployment monitoring)
    if (method === 'GET' && pathname === '/api/health') {
      await db.get('SELECT 1 AS ok');
      sendJson(res, 200, {
        status: 'ok',
        database: db.dialect,
        ...(db.mysqlError ? { mysqlError: db.mysqlError } : {}),
        currency: 'HKD',
        timestamp: new Date().toISOString()
      });
      return;
    }

    // 1. PUBLIC STORE BOOTSTRAP (products, categories, active promos, store info, payment methods)
    if (method === 'GET' && pathname === '/api/store') {
      const categories = (
        await db.all('SELECT * FROM categories ORDER BY sort_order ASC, title ASC')
      ).map(formatCategoryRow);

      const products = (
        await db.all(
          'SELECT * FROM products WHERE is_archived = 0 ORDER BY is_featured DESC, created_at ASC'
        )
      ).map(formatProductRow);

      const promotions = (
        await db.all('SELECT * FROM promotions WHERE is_active = 1 ORDER BY created_at DESC')
      ).map((r) => ({
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        discountType: r.discount_type,
        discountValue: Number(r.discount_value),
        minSpend: Number(r.min_spend)
      }));

      const storeInfo = await getSetting('store_info', {});
      const rewardConfig = await getSetting('reward_config', DEFAULT_REWARD_CONFIG);
      const shippingConfig = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);
      const paymentMethods = await getPublicPaymentMethods('');

      sendJson(res, 200, {
        currency: 'HKD',
        cardGatewayConfigured: Boolean(STRIPE_SECRET_KEY),
        storeInfo,
        rewardConfig,
        shippingConfig,
        supportedCountries: SUPPORTED_COUNTRIES,
        categories,
        products,
        promotions,
        paymentMethods
      });
      return;
    }

    // 1B. ADDRESS AUTOCOMPLETE & REVERSE GEOCODING
    if (method === 'GET' && pathname === '/api/address/search') {
      const q = url.searchParams.get('q') || '';
      const suggestions = await searchAddressSuggestions(q);
      sendJson(res, 200, { suggestions });
      return;
    }

    if (method === 'POST' && pathname === '/api/address/reverse') {
      const body = await readJsonBody(req);
      try {
        const address = await reverseGeocodeCoords(body.lat, body.lng);
        sendJson(res, 200, { address });
      } catch (geoErr) {
        sendJson(res, 400, { error: geoErr.message || 'Location lookup failed.' });
      }
      return;
    }

    // 1C. REAL-TIME SERVER CHECKOUT QUOTE (Rewards + Destination Shipping + Payment Eligibility)
    if (method === 'POST' && pathname === '/api/checkout/quote') {
      const body = await readJsonBody(req);
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const customerEmail = String(body.customerEmail || '').trim();
      const customerPhone = String(body.customerPhone || '').trim();
      const countryCode = normalizeCountryCode(body.countryCode);
      const igFollowClaimed = Boolean(body.igFollowClaimed);

      let subtotal = 0;
      for (const reqItem of rawItems) {
        const prodRow = await db.get(
          'SELECT price FROM products WHERE id = ? AND is_archived = 0',
          String(reqItem.productId || '')
        );
        if (!prodRow) continue;
        const qty = Math.max(0, Math.floor(Number(reqItem.quantity || 0)));
        subtotal = Math.round((subtotal + Number(prodRow.price) * qty) * 100) / 100;
      }

      const rewardConfig = await getSetting('reward_config', DEFAULT_REWARD_CONFIG);
      const shippingConfig = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);
      const quote = await calculateDestinationQuote({
        db,
        subtotal,
        countryCode,
        rewardConfig,
        shippingConfig,
        customerEmail,
        customerPhone,
        igFollowClaimed
      });
      const availablePaymentMethods = await getPublicPaymentMethods(quote.countryCode);

      sendJson(res, 200, {
        ...quote,
        availablePaymentMethods,
        supportedCountries: SUPPORTED_COUNTRIES
      });
      return;
    }

    // 2. MANUAL PROMO CODE ENDPOINT RETIRED (Replaced by Automated Order Rewards)
    if (method === 'POST' && pathname === '/api/promotions/validate') {
      sendJson(res, 410, {
        error:
          'Manual promo codes have been replaced by automatic loyalty rewards (Free Shipping every 3 qualifying orders, plus automatic discount at 10 qualifying orders).'
      });
      return;
    }

    // 3. CREATE ORDER (Atomic inventory check & deduction, idempotency, PayMongo or Manual/COD)
    if (method === 'POST' && pathname === '/api/orders') {
      const body = await readJsonBody(req);
      const idempotencyKey = String(body.idempotencyKey || '').trim() || null;

      if (idempotencyKey) {
        const existing = await db.get(
          'SELECT * FROM orders WHERE idempotency_key = ?',
          idempotencyKey
        );
        if (existing) {
          sendJson(res, 200, { order: formatOrderRow(existing), duplicate: true });
          return;
        }
      }

      // PCI compliance guard: reject raw PAN or CVV payloads if any client sends them directly
      if (body.cardNumber || body.cvv || body.securityCode) {
        sendJson(res, 400, {
          error:
            'Raw card numbers and CVV codes must never be transmitted directly or stored in our database.'
        });
        return;
      }

      if (body.policyAccepted !== true) {
        sendJson(res, 400, {
          error:
            'You must acknowledge the No Refund and No Return Policy before placing your order.'
        });
        return;
      }

      const customerName = String(body.customerName || '').trim();
      const customerEmail = String(body.customerEmail || '').trim();
      const customerPhone = String(body.customerPhone || '').trim();
      const orderNotes = String(body.orderNotes || '').trim();
      const paymentMethod = String(body.paymentMethod || body.paymentMethodKey || '').trim();
      const rawPaymentReference = String(body.paymentReference || '').trim();
      const rawProofImage = String(body.paymentProofImage || '').trim();
      const addressSource = String(body.addressSource || 'manual').trim();
      const igFollowClaimed = Boolean(body.igFollowClaimed);
      const rawItems = Array.isArray(body.items) ? body.items : [];

      let paymentProofImage = '';
      if (rawProofImage) {
        if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(rawProofImage)) {
          sendJson(res, 400, {
            error: 'Unsupported payment screenshot format. Please upload a PNG, JPG, or WebP image.'
          });
          return;
        }
        if (rawProofImage.length > 4 * 1024 * 1024) {
          sendJson(res, 400, {
            error: 'Payment screenshot file is too large. Please upload an image under 3 MB.'
          });
          return;
        }
        paymentProofImage = rawProofImage;
      }

      if (!customerName || customerName.length < 2) {
        sendJson(res, 400, { error: 'Please provide your full name.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        sendJson(res, 400, { error: 'Please provide a valid email address.' });
        return;
      }
      if (!customerPhone || customerPhone.replace(/\D/g, '').length < 7) {
        sendJson(res, 400, { error: 'Please provide a valid contact number.' });
        return;
      }
      if (rawItems.length === 0) {
        sendJson(res, 400, { error: 'Your shopping bag is empty.' });
        return;
      }

      // Strictly validate structured delivery address & ISO country code
      const addrCheck = validateAddressPayload(body);
      if (!addrCheck.valid) {
        sendJson(res, 400, { error: addrCheck.errors[0] });
        return;
      }
      const {
        street: addressStreet,
        city: addressCity,
        province: addressProvince,
        postalCode: addressPostal,
        countryCode,
        countryName,
        destinationZone
      } = addrCheck.normalized;

      const rewardConfig = await getSetting('reward_config', DEFAULT_REWARD_CONFIG);
      const shippingConfig = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);

      // CRITICAL SECURITY CHECK: Cash on Delivery (COD) is exclusively permitted for verified Hong Kong (HK) addresses
      if (paymentMethod === 'cod' && (countryCode !== 'HK' || !shippingConfig.HK?.codEnabled)) {
        sendJson(res, 400, {
          error:
            'Cash on Delivery (COD) is exclusively available for verified Hong Kong (HK) delivery addresses.'
        });
        return;
      }

      const availableMethods = await getPublicPaymentMethods(countryCode);
      const chosenMethod = availableMethods.find((m) => m.key === paymentMethod);
      if (!chosenMethod) {
        sendJson(res, 400, {
          error: 'Selected payment method is not permitted for this delivery destination.'
        });
        return;
      }
      if (chosenMethod.requiresReference && !paymentProofImage) {
        sendJson(res, 400, {
          error: `Please upload your payment confirmation screenshot for ${chosenMethod.label}.`
        });
        return;
      }
      const paymentReference =
        rawPaymentReference || (paymentProofImage ? 'SCREENSHOT-PROOF' : '');

      let createdOrder = null;

      try {
        createdOrder = await db.transaction(async (tx) => {
          const verifiedItems = [];
          let subtotal = 0;

          for (const reqItem of rawItems) {
            const prodRow = await tx.get(
              'SELECT * FROM products WHERE id = ? AND is_archived = 0',
              String(reqItem.productId || '')
            );
            if (!prodRow) {
              throw new Error(`One of the items in your bag is no longer available.`);
            }

            const qty = Math.floor(Number(reqItem.quantity || 0));
            if (qty < 1) {
              throw new Error(`Invalid quantity for ${prodRow.full_name}.`);
            }

            const variations = JSON.parse(prodRow.variations_json || '[]');
            let chosenVar = null;
            let itemImage = JSON.parse(prodRow.images_json || '[]')[0] || '/images/hero-pink-bag.png';

            if (variations.length > 0) {
              const varId = String(reqItem.variationId || variations[0].id);
              let vIndex = variations.findIndex((v) => v.id === varId);
              if (vIndex === -1 && varId.endsWith('-default')) {
                vIndex = 0;
              }
              if (vIndex === -1) {
                throw new Error(`Selected variation for ${prodRow.full_name} is unavailable.`);
              }
              chosenVar = variations[vIndex];
              if (qty > Number(chosenVar.stock || 0)) {
                throw new Error(
                  `Only ${chosenVar.stock} left in stock for ${prodRow.full_name} (${chosenVar.name}).`
                );
              }
              variations[vIndex].stock = Number(chosenVar.stock) - qty;
              itemImage = chosenVar.image || itemImage;
              const totalVarStock = variations.reduce(
                (acc, v) => acc + Math.max(0, Number(v.stock || 0)),
                0
              );
              await tx.run(
                'UPDATE products SET variations_json = ?, stock = ?, updated_at = ? WHERE id = ?',
                JSON.stringify(variations),
                totalVarStock,
                new Date().toISOString(),
                prodRow.id
              );
            } else {
              if (qty > Number(prodRow.stock || 0)) {
                throw new Error(
                  `Only ${prodRow.stock} left in stock for ${prodRow.full_name}.`
                );
              }
              await tx.run(
                'UPDATE products SET stock = ?, updated_at = ? WHERE id = ?',
                Number(prodRow.stock) - qty,
                new Date().toISOString(),
                prodRow.id
              );
            }

            const unitPrice = Number(prodRow.price);
            const lineTotal = Math.round(unitPrice * qty * 100) / 100;
            subtotal = Math.round((subtotal + lineTotal) * 100) / 100;

            const isGymItem =
              String(prodRow.category_key || '').toLowerCase() === 'gym-wear' ||
              String(prodRow.collection || '').toLowerCase() === 'gym wear' ||
              String(prodRow.collection || '').toLowerCase() === 'gym-wear';

            verifiedItems.push({
              productId: prodRow.id,
              slug: prodRow.slug,
              name: prodRow.full_name,
              categoryKey: prodRow.category_key || '',
              collection: isGymItem ? 'gym-wear' : 'thrifts-and-fits',
              collectionLabel: isGymItem ? 'GYM WEAR' : 'THRFTS & FTS',
              variationId: chosenVar ? chosenVar.id : null,
              variationName: chosenVar ? chosenVar.name : 'Standard',
              price: unitPrice,
              quantity: qty,
              lineTotal,
              image: itemImage
            });
          }

          // Centralized server-side quote calculation (ignores client discounts/shipping)
          const quote = await calculateDestinationQuote({
            db: tx,
            subtotal,
            countryCode,
            rewardConfig,
            shippingConfig,
            customerEmail,
            customerPhone,
            igFollowClaimed
          });

          if (!quote.shippingAvailable) {
            throw new Error(quote.shippingError || 'Shipping is currently unavailable for your destination.');
          }
          if (paymentMethod === 'cod' && !quote.codAllowed) {
            throw new Error('Cash on Delivery (COD) is only allowed for Hong Kong addresses.');
          }

          const { discountAmount, shippingFee, shippingSaved, total, rewards } = quote;
          const appliedCode = rewards.loyaltyDiscountUnlocked && !quote.followDiscountApplied
            ? 'AUTO-LOYALTY-10'
            : quote.followDiscountApplied
              ? 'IG-FOLLOW-10'
              : rewards.freeShippingUnlocked
                ? 'AUTO-FREESHIP-3'
                : null;

          const orderId = crypto.randomUUID();
          const referenceNumber = generateOrderRef();
          const now = new Date().toISOString();

          const initialPaymentStatus =
            paymentMethod === 'cod'
              ? 'Pending Payment'
              : chosenMethod.requiresReference || paymentProofImage
                ? 'Pending Verification'
                : 'Pending Payment';

          const initialOrderStatus =
            paymentMethod === 'cod' ? 'Pending' : 'Awaiting Payment';

          const validatedAddressPayload = {
            street: addressStreet,
            city: addressCity,
            province: addressProvince,
            postalCode: addressPostal,
            countryCode,
            countryName,
            destinationZone,
            verificationSource: addressSource
          };

          await tx.run(
            `INSERT INTO orders (
              id, reference_number, idempotency_key, customer_name, customer_email, customer_phone,
              address_street, address_city, address_province, address_postal,
              country_code, destination_zone, validated_address_json,
              order_notes, items_json, subtotal, discount_code, discount_amount, shipping_fee, total,
              reward_tier, reward_summary, qualifying_orders_at_checkout, currency, policy_accepted,
              payment_method_key, payment_method, payment_reference, payment_proof_image,
              payment_status, order_status, created_at, updated_at
            ) VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )`,
            orderId,
            referenceNumber,
            idempotencyKey,
            customerName,
            customerEmail,
            customerPhone,
            addressStreet,
            addressCity,
            addressProvince,
            addressPostal,
            countryCode,
            destinationZone,
            JSON.stringify(validatedAddressPayload),
            orderNotes,
            JSON.stringify(verifiedItems),
            subtotal,
            appliedCode,
            discountAmount,
            shippingFee,
            total,
            rewards.rewardTier,
            rewards.statusLabel,
            rewards.qualifyingCount,
            'HKD',
            1,
            paymentMethod,
            chosenMethod.label,
            paymentReference,
            paymentProofImage,
            initialPaymentStatus,
            initialOrderStatus,
            now,
            now
          );

          await tx.run(
            `INSERT INTO payment_transactions (
              id, order_id, order_ref, customer_name, customer_email,
              payment_method_key, payment_method_label, amount_hkd, currency,
              payment_reference, proof_image_data, status, verified_by_admin,
              notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'HKD', ?, ?, ?, 0, ?, ?, ?)`,
            `ptx-${crypto.randomBytes(6).toString('hex')}`,
            orderId,
            referenceNumber,
            customerName,
            customerEmail,
            paymentMethod,
            chosenMethod.label,
            total,
            paymentReference,
            paymentProofImage,
            initialPaymentStatus,
            paymentProofImage
              ? 'Customer uploaded screenshot proof of payment.'
              : paymentMethod === 'cod'
                ? 'Cash on Delivery (HK) to be collected on delivery.'
                : 'Awaiting payment confirmation.',
            now,
            now
          );

          const cleanEmail = normalizeEmail(customerEmail);
          const cleanPhone = normalizePhone(customerPhone);
          if (rewards.freeShippingUnlocked && shippingSaved > 0) {
            await tx.run(
              `INSERT INTO reward_transactions (
                id, customer_key, customer_email, customer_phone, order_id, order_ref,
                reward_type, milestone_index, discount_amount, shipping_saved, status, note, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Applied', ?, ?)`,
              createTransactionId(),
              rewards.customerKey,
              cleanEmail,
              cleanPhone,
              orderId,
              referenceNumber,
              'free_shipping',
              rewards.qualifyingCount,
              0,
              shippingSaved,
              `Automatic free shipping (${rewards.qualifyingCount} qualifying orders)`,
              now
            );
          }

          if (quote.followDiscountApplied && discountAmount > 0) {
            await tx.run(
              `INSERT INTO reward_transactions (
                id, customer_key, customer_email, customer_phone, order_id, order_ref,
                reward_type, milestone_index, discount_amount, shipping_saved, status, note, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Applied', ?, ?)`,
              createTransactionId(),
              rewards.customerKey || cleanEmail || `phone:${cleanPhone}`,
              cleanEmail,
              cleanPhone,
              orderId,
              referenceNumber,
              'ig_follow_10',
              1,
              discountAmount,
              shippingSaved,
              'Instagram Follow Discount (10% off @tnf_hershechoco)',
              now
            );
          } else if (rewards.loyaltyDiscountUnlocked && discountAmount > 0) {
            const alreadyClaimed = await tx.get(
              `SELECT id FROM reward_transactions
               WHERE (customer_key = ? OR (? != '' AND LOWER(TRIM(customer_email)) = ?))
                 AND reward_type = 'tier_10_discount'
                 AND milestone_index = ?
                 AND status = 'Applied'
               LIMIT 1`,
              rewards.customerKey,
              cleanEmail,
              cleanEmail,
              rewards.current10Milestone
            );
            if (alreadyClaimed) {
              throw new Error(
                'Loyalty milestone discount was already redeemed for this milestone. Please refresh checkout.'
              );
            }

            await tx.run(
              `INSERT INTO reward_transactions (
                id, customer_key, customer_email, customer_phone, order_id, order_ref,
                reward_type, milestone_index, discount_amount, shipping_saved, status, note, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Applied', ?, ?)`,
              createTransactionId(),
              rewards.customerKey,
              cleanEmail,
              cleanPhone,
              orderId,
              referenceNumber,
              'tier_10_discount',
              rewards.current10Milestone,
              discountAmount,
              shippingSaved,
              `Automatic 10-order loyalty discount (${rewards.discountConfig.discountValue}${
                rewards.discountConfig.discountType === 'percent' ? '%' : ' fixed'
              })`,
              now
            );
          }

          return formatOrderRow(await tx.get('SELECT * FROM orders WHERE id = ?', orderId));
        });
      } catch (txErr) {
        sendJson(res, 400, { error: txErr.message || 'Could not process order.' });
        return;
      }

      // If Stripe HKD gateway is configured for Mastercard or UnionPay, create a real HKD Checkout Session
      if ((paymentMethod === 'mastercard' || paymentMethod === 'unionpay') && STRIPE_SECRET_KEY) {
        try {
          const origin = req.headers.origin || 'http://localhost:5173';
          const params = new URLSearchParams();
          params.set('mode', 'payment');
          params.set('success_url', `${origin}/order-confirmation/${createdOrder.referenceNumber}?email=${encodeURIComponent(createdOrder.customerEmail)}&verify=1`);
          params.set('cancel_url', `${origin}/checkout`);
          params.set('customer_email', createdOrder.customerEmail);
          params.append('payment_method_types[]', paymentMethod === 'unionpay' ? 'unionpay' : 'card');
          params.set('line_items[0][price_data][currency]', 'hkd');
          params.set('line_items[0][price_data][unit_amount]', String(Math.round(createdOrder.total * 100)));
          params.set('line_items[0][price_data][product_data][name]', `Thrifts & Fits by Hershe Order ${createdOrder.referenceNumber}`);
          params.set('line_items[0][quantity]', '1');

          const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
          });
          const stripeData = await stripeRes.json();
          if (stripeData?.id && stripeData?.url) {
            await db.run(
              'UPDATE orders SET paymongo_session_id = ? WHERE id = ?',
              stripeData.id,
              createdOrder.id
            );
            sendJson(res, 201, { order: createdOrder, checkoutUrl: stripeData.url });
            return;
          }
        } catch {
          // Keep Pending Payment status cleanly if gateway call fails
        }
      }

      sendJson(res, 201, { order: createdOrder });
      return;
    }

    // 4. ORDER LOOKUP / TRACKING (Requires BOTH Order Reference + Customer Email for security)
    if (method === 'GET' && pathname === '/api/orders/track') {
      const ref = String(url.searchParams.get('ref') || '').trim().toUpperCase();
      const email = String(url.searchParams.get('email') || '').trim().toLowerCase();
      if (!ref || !email) {
        sendJson(res, 400, {
          error: 'Please enter both your Order Reference Number and Email Address.'
        });
        return;
      }
      const row = await db.get(
        'SELECT * FROM orders WHERE UPPER(reference_number) = ? AND LOWER(customer_email) = ?',
        ref,
        email
      );
      if (!row) {
        sendJson(res, 404, {
          error: 'No matching order found for that reference number and email address.'
        });
        return;
      }

      // If Stripe session exists, verify server-side payment status honestly before marking Paid
      if (row.paymongo_session_id && row.paymongo_session_id.startsWith('cs_') && STRIPE_SECRET_KEY) {
        try {
          const stripeRes = await fetch(
            `https://api.stripe.com/v1/checkout_sessions/${encodeURIComponent(row.paymongo_session_id)}`,
            { headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` } }
          );
          const stripeData = await stripeRes.json();
          if (stripeData?.payment_status === 'paid' && row.payment_status !== 'Paid') {
            await db.run(
              'UPDATE orders SET payment_status = ?, order_status = ?, updated_at = ? WHERE id = ?',
              'Paid',
              'Payment Confirmed',
              new Date().toISOString(),
              row.id
            );
            await db.run(
              'UPDATE payment_transactions SET status = ?, updated_at = ? WHERE order_id = ?',
              'Paid',
              new Date().toISOString(),
              row.id
            );
            row.payment_status = 'Paid';
            row.order_status = 'Payment Confirmed';
          }
        } catch {
          // Ignore network error during live check
        }
      }

      sendJson(res, 200, { order: formatOrderRow(row) });
      return;
    }

    // 5. CONTACT US INQUIRY SUBMISSION
    if (method === 'POST' && pathname === '/api/inquiries') {
      const body = await readJsonBody(req);
      // Honeypot check
      if (body.website_url) {
        sendJson(res, 200, { ok: true });
        return;
      }
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const subject = String(body.subject || 'General Inquiry').trim();
      const message = String(body.message || '').trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
        sendJson(res, 400, {
          error: 'Please enter your name, a valid email address, and your message.'
        });
        return;
      }
      await db.run(
        `INSERT INTO inquiries (id, name, email, subject, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'New', ?)`,
        crypto.randomUUID(),
        name,
        email,
        subject,
        message,
        new Date().toISOString()
      );

      sendJson(res, 201, {
        message: 'Thank you for reaching out. Our concierge team has received your message.'
      });
      return;
    }

    // 6. NEWSLETTER SUBSCRIPTION
    if (method === 'POST' && pathname === '/api/newsletter') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(res, 400, { error: 'Please enter a valid email address.' });
        return;
      }
      await db.insertSubscriberIgnore(crypto.randomUUID(), email, new Date().toISOString());

      sendJson(res, 201, {
        message: 'You are now subscribed to Thrifts & Fits by Hershe updates.'
      });
      return;
    }

    // ========================================================================
    // ADMIN AUTHENTICATION & PROTECTED MANAGEMENT ENDPOINTS
    // ========================================================================

    if (method === 'POST' && pathname === '/api/admin/login') {
      const body = await readJsonBody(req);
      const passcode = String(body.passcode || '');
      if (passcode !== ADMIN_PASSCODE) {
        sendJson(res, 401, { error: 'Invalid administrator passcode.' });
        return;
      }
      sendJson(res, 200, { token: createAdminToken() });
      return;
    }

    if (pathname.startsWith('/api/admin/')) {
      if (!verifyAdminToken(req)) {
        sendJson(res, 401, { error: 'Unauthorized. Please sign in to Admin.' });
        return;
      }

      // Admin full dashboard snapshot
      if (method === 'GET' && pathname === '/api/admin/overview') {
        const products = (
          await db.all('SELECT * FROM products ORDER BY created_at DESC')
        ).map(formatProductRow);
        const categories = (
          await db.all('SELECT * FROM categories ORDER BY sort_order ASC')
        ).map(formatCategoryRow);
        const orders = (
          await db.all('SELECT * FROM orders ORDER BY created_at DESC')
        ).map(formatOrderRow);
        const promotions = (
          await db.all('SELECT * FROM promotions ORDER BY created_at DESC')
        ).map((r) => ({
          id: r.id,
          code: r.code,
          title: r.title,
          description: r.description,
          discountType: r.discount_type,
          discountValue: Number(r.discount_value),
          minSpend: Number(r.min_spend),
          isActive: Boolean(r.is_active)
        }));
        const inquiries = await db.all('SELECT * FROM inquiries ORDER BY created_at DESC');
        const subscribers = await db.all('SELECT * FROM subscribers ORDER BY created_at DESC');

        const rewardConfig = await getSetting('reward_config', DEFAULT_REWARD_CONFIG);
        const shippingConfig = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);
        const rewardTransactions = await db.all(
          'SELECT * FROM reward_transactions ORDER BY created_at DESC LIMIT 120'
        );
        const paymentTransactions = await db.all(
          'SELECT * FROM payment_transactions ORDER BY created_at DESC LIMIT 150'
        );

        // Build live customer reward profiles from orders table
        const customerMap = new Map();
        const allOrderRows = await db.all('SELECT * FROM orders ORDER BY created_at ASC');
        for (const r of allOrderRows) {
          const email = normalizeEmail(r.customer_email);
          const phone = normalizePhone(r.customer_phone);
          const key = email || `phone:${phone}`;
          if (!customerMap.has(key)) {
            customerMap.set(key, {
              customerKey: key,
              customerName: r.customer_name,
              customerEmail: r.customer_email,
              customerPhone: r.customer_phone,
              totalOrders: 0,
              qualifyingOrders: 0,
              totalSpent: 0,
              lastDestination: r.country_code || r.destination_zone || 'N/A',
              lastOrderAt: r.created_at
            });
          }
          const rec = customerMap.get(key);
          rec.totalOrders += 1;
          rec.lastOrderAt = r.created_at;
          if (r.country_code) rec.lastDestination = r.country_code;
          if (isQualifyingOrderRow(r)) {
            rec.qualifyingOrders += 1;
            rec.totalSpent = Math.round((rec.totalSpent + Number(r.total || 0)) * 100) / 100;
          }
        }
        const customerRewards = Array.from(customerMap.values()).map((rec) => {
          const q = rec.qualifyingOrders;
          const mod = q % (rewardConfig.discountMilestone || 10);
          const eligibleTier =
            q >= (rewardConfig.discountMilestone || 10) && mod === 0
              ? 'Free Shipping + 10-Order Discount'
              : mod >= (rewardConfig.freeShippingMilestone || 3)
                ? 'Free Shipping (3+ Orders)'
                : 'Regular Shipping';
          return { ...rec, eligibleTier };
        });

        sendJson(res, 200, {
          database: db.dialect,
          products,
          categories,
          orders,
          promotions,
          inquiries,
          subscribers,
          rewardConfig,
          shippingConfig,
          customerRewards,
          rewardTransactions,
          paymentTransactions,
          supportedCountries: SUPPORTED_COUNTRIES,
          currency: 'HKD',
          storeInfo: await getSetting('store_info', {}),
          paymentMethods: await getSetting('payment_methods', {}),
          cardGatewayConfigured: Boolean(STRIPE_SECRET_KEY),
          paymongoConfigured: Boolean(PAYMONGO_SECRET_KEY)
        });
        return;
      }

      // Admin base64 image upload to public/uploads
      if (method === 'POST' && pathname === '/api/admin/upload') {
        const body = await readJsonBody(req);
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) {
          sendJson(res, 400, { error: 'Unsupported image format. Use PNG, JPG, or WebP.' });
          return;
        }
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const buffer = Buffer.from(match[2], 'base64');
        const filename = `product-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
        fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
        sendJson(res, 201, { url: `/uploads/${filename}` });
        return;
      }

      // Admin Create or Update Product
      if (method === 'POST' && pathname === '/api/admin/products') {
        const b = await readJsonBody(req);
        const id = b.id ? String(b.id) : `prod-${crypto.randomBytes(4).toString('hex')}`;
        const fullName = String(b.fullName || b.name || '').trim();
        const name = String(b.name || fullName).trim();
        if (!fullName) {
          sendJson(res, 400, { error: 'Product name is required.' });
          return;
        }
        let slug = slugify(b.slug || fullName) || id;
        const existingSlug = await db.get(
          'SELECT id FROM products WHERE slug = ? AND id != ?',
          slug,
          id
        );
        if (existingSlug) slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;

        const price = Math.max(0, Number(b.priceNumber ?? b.price ?? 0));
        const compareAt = b.compareAtPrice ? Number(b.compareAtPrice) : null;
        const variations = Array.isArray(b.variations) ? b.variations : [];
        const images =
          Array.isArray(b.images) && b.images.length > 0
            ? b.images
            : ['/images/hero-pink-bag.png'];
        const stock =
          variations.length > 0
            ? variations.reduce((s, v) => s + Math.max(0, Number(v.stock || 0)), 0)
            : Math.max(0, Math.floor(Number(b.stock || 0)));

        const now = new Date().toISOString();
        const exists = await db.get('SELECT id FROM products WHERE id = ?', id);

        if (exists) {
          await db.run(
            `UPDATE products SET
              slug = ?, name = ?, full_name = ?, category_key = ?, collection = ?,
              price = ?, compare_at_price = ?, stock = ?, variations_json = ?, images_json = ?,
              badge = ?, badge_tag = ?, is_featured = ?, is_new_arrival = ?, is_archived = ?,
              material = ?, dimensions = ?, description = ?, shipping_info = ?, full_bleed = ?,
              updated_at = ?
            WHERE id = ?`,
            slug,
            name,
            fullName,
            String(b.categoryKey || 'bowler'),
            String(b.collection || 'New Arrivals'),
            price,
            compareAt,
            stock,
            JSON.stringify(variations),
            JSON.stringify(images),
            b.badge || 'Iterate',
            b.badgeTag || null,
            b.isFeatured ? 1 : 0,
            b.isNewArrival ? 1 : 0,
            b.isArchived ? 1 : 0,
            String(b.material || ''),
            String(b.dimensions || ''),
            String(b.description || ''),
            String(b.shippingInfo || ''),
            b.fullBleed ? 1 : 0,
            now,
            id
          );
        } else {
          await db.run(
            `INSERT INTO products (
              id, slug, name, full_name, category_key, collection, price, compare_at_price,
              stock, variations_json, images_json, badge, badge_tag, is_featured, is_new_arrival,
              is_archived, rating, reviews_count, material, dimensions, description,
              shipping_info, card_gradient, full_bleed, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
            id,
            slug,
            name,
            fullName,
            String(b.categoryKey || 'bowler'),
            String(b.collection || 'New Arrivals'),
            price,
            compareAt,
            stock,
            JSON.stringify(variations),
            JSON.stringify(images),
            b.badge || 'Iterate',
            b.badgeTag || null,
            b.isFeatured ? 1 : 0,
            b.isNewArrival ? 1 : 0,
            b.isArchived ? 1 : 0,
            String(b.material || ''),
            String(b.dimensions || ''),
            String(b.description || ''),
            String(b.shippingInfo || ''),
            'radial-gradient(circle at 50% 35%, #fff6f8 0%, #f5d8e2 58%, #e9c3d4 100%)',
            b.fullBleed ? 1 : 0,
            now,
            now
          );
        }

        const saved = formatProductRow(
          await db.get('SELECT * FROM products WHERE id = ?', id)
        );
        sendJson(res, 200, { product: saved });
        return;
      }

      // Admin Delete Product
      if (method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
        const prodId = decodeURIComponent(pathname.replace('/api/admin/products/', ''));
        await db.run('DELETE FROM products WHERE id = ?', prodId);
        sendJson(res, 200, { deleted: prodId });
        return;
      }

      // Admin Create/Update Category
      if (method === 'POST' && pathname === '/api/admin/categories') {
        const b = await readJsonBody(req);
        const key = slugify(b.key || b.title);
        const title = String(b.title || '').trim();
        if (!key || !title) {
          sendJson(res, 400, { error: 'Category title is required.' });
          return;
        }
        await db.upsertCategory({
          key,
          title,
          description: String(b.description || ''),
          image: String(b.image || '/images/hero-pink-bag.png'),
          bg: String(b.bg || 'linear-gradient(145deg, #f8dde4 0%, #efc4d0 100%)'),
          fullBleed: Boolean(b.fullBleed),
          sortOrder: Number(b.sortOrder || 0)
        });
        sendJson(res, 200, { ok: true });
        return;
      }

      // Admin Delete Category
      if (method === 'DELETE' && pathname.startsWith('/api/admin/categories/')) {
        const catKey = decodeURIComponent(pathname.replace('/api/admin/categories/', ''));
        const linked = await db.get(
          'SELECT COUNT(*) AS c FROM products WHERE category_key = ?',
          catKey
        );
        if ((linked?.c || 0) > 0) {
          sendJson(res, 400, {
            error: 'Cannot delete a category that still contains products. Reassign or delete its products first.'
          });
          return;
        }
        await db.run('DELETE FROM categories WHERE `key` = ?', catKey);
        sendJson(res, 200, { deleted: catKey });
        return;
      }

      // Admin Update Order Status & Verify Payment (restores stock if transitioning to Cancelled)
      if (method === 'PATCH' && pathname.startsWith('/api/admin/orders/')) {
        const orderId = decodeURIComponent(pathname.replace('/api/admin/orders/', ''));
        const body = await readJsonBody(req);
        const existing = await db.get('SELECT * FROM orders WHERE id = ?', orderId);
        if (!existing) {
          sendJson(res, 404, { error: 'Order not found.' });
          return;
        }

        const nextOrderStatus = body.orderStatus || existing.order_status;
        const nextPaymentStatus = body.paymentStatus || existing.payment_status;

        await db.transaction(async (tx) => {
          if (existing.order_status !== 'Cancelled' && nextOrderStatus === 'Cancelled') {
            const items = JSON.parse(existing.items_json || '[]');
            for (const it of items) {
              const pRow = await tx.get('SELECT * FROM products WHERE id = ?', it.productId);
              if (!pRow) continue;
              const vars = JSON.parse(pRow.variations_json || '[]');
              if (vars.length > 0 && it.variationId) {
                const idx = vars.findIndex((v) => v.id === it.variationId);
                if (idx !== -1) {
                  vars[idx].stock = Number(vars[idx].stock || 0) + Number(it.quantity || 0);
                }
                const sum = vars.reduce((s, v) => s + Math.max(0, Number(v.stock || 0)), 0);
                await tx.run(
                  'UPDATE products SET variations_json = ?, stock = ? WHERE id = ?',
                  JSON.stringify(vars),
                  sum,
                  pRow.id
                );
              } else {
                await tx.run(
                  'UPDATE products SET stock = stock + ? WHERE id = ?',
                  Number(it.quantity || 0),
                  pRow.id
                );
              }
            }
          }

          await tx.run(
            'UPDATE orders SET order_status = ?, payment_status = ?, updated_at = ? WHERE id = ?',
            nextOrderStatus,
            nextPaymentStatus,
            new Date().toISOString(),
            orderId
          );
          await tx.run(
            'UPDATE payment_transactions SET status = ?, verified_by_admin = ?, updated_at = ? WHERE order_id = ?',
            nextPaymentStatus,
            nextPaymentStatus === 'Paid' ? 1 : 0,
            new Date().toISOString(),
            orderId
          );

          if (
            nextOrderStatus === 'Cancelled' ||
            nextPaymentStatus === 'Cancelled' ||
            nextPaymentStatus === 'Payment Rejected' ||
            nextPaymentStatus === 'Refunded' ||
            nextPaymentStatus === 'Failed'
          ) {
            await tx.run(
              "UPDATE reward_transactions SET status = 'Released' WHERE order_id = ?",
              orderId
            );
          }
        });

        const updated = formatOrderRow(
          await db.get('SELECT * FROM orders WHERE id = ?', orderId)
        );
        sendJson(res, 200, { order: updated });
        return;
      }

      // Admin Promotions CRUD
      if (method === 'POST' && pathname === '/api/admin/promotions') {
        const b = await readJsonBody(req);
        const id = b.id || `promo-${crypto.randomBytes(3).toString('hex')}`;
        const code = String(b.code || '').trim().toUpperCase();
        const title = String(b.title || '').trim();
        if (!code || !title) {
          sendJson(res, 400, { error: 'Promo code and title are required.' });
          return;
        }
        await db.upsertPromo({
          id,
          code,
          title,
          description: String(b.description || ''),
          discountType: b.discountType === 'fixed' ? 'fixed' : 'percent',
          discountValue: Math.max(0, Number(b.discountValue || 0)),
          minSpend: Math.max(0, Number(b.minSpend || 0)),
          isActive: Boolean(b.isActive),
          createdAt: new Date().toISOString()
        });
        sendJson(res, 200, { ok: true });
        return;
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/promotions/')) {
        const promoId = decodeURIComponent(
          pathname.replace('/api/admin/promotions/', '')
        );
        await db.run('DELETE FROM promotions WHERE id = ?', promoId);
        sendJson(res, 200, { ok: true });
        return;
      }

      // Admin Store Settings, Rewards Config, Shipping Config & Payment Methods update
      if (method === 'PUT' && pathname === '/api/admin/settings') {
        const b = await readJsonBody(req);
        if (b.storeInfo) await setSetting('store_info', b.storeInfo);
        if (b.paymentMethods) await setSetting('payment_methods', b.paymentMethods);
        if (b.rewardConfig) {
          const cleanRc = {
            freeShippingMilestone: Math.max(1, Math.floor(Number(b.rewardConfig.freeShippingMilestone || 3))),
            discountMilestone: Math.max(2, Math.floor(Number(b.rewardConfig.discountMilestone || 10))),
            discountType: b.rewardConfig.discountType === 'fixed' ? 'fixed' : 'percent',
            discountValue: Math.max(0, Number(b.rewardConfig.discountValue ?? 15))
          };
          await setSetting('reward_config', cleanRc);
        }
        if (b.shippingConfig) {
          const prevSc = await getSetting('shipping_config', DEFAULT_SHIPPING_CONFIG);
          const nextSc = { ...prevSc };
          for (const zoneKey of ['HK', 'PH', 'INTL']) {
            if (b.shippingConfig[zoneKey]) {
              nextSc[zoneKey] = {
                enabled: Boolean(b.shippingConfig[zoneKey].enabled),
                label: String(b.shippingConfig[zoneKey].label || zoneKey),
                rate: Math.max(0, Number(b.shippingConfig[zoneKey].rate ?? 0)),
                codEnabled: zoneKey === 'HK' ? Boolean(b.shippingConfig[zoneKey].codEnabled ?? true) : false
              };
            }
          }
          await setSetting('shipping_config', nextSc);
        }
        sendJson(res, 200, { ok: true });
        return;
      }
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'API route not found.' });
      return;
    }

    // Serve built production Vite bundle (dist/) & public static files for Hostinger (shop.hersheofficial.com)
    if (method === 'GET' || method === 'HEAD') {
      const cleanRelPath = decodeURIComponent(pathname).replace(/^\/+/, '');
      const candidates = [
        path.join(DIST_DIR, cleanRelPath),
        path.join(PUBLIC_DIR, cleanRelPath)
      ];
      for (const candidate of candidates) {
        const resolved = path.resolve(candidate);
        const insideAllowed =
          resolved.startsWith(DIST_DIR + path.sep) || resolved.startsWith(PUBLIC_DIR + path.sep);
        if (
          insideAllowed &&
          cleanRelPath &&
          fs.existsSync(resolved) &&
          fs.statSync(resolved).isFile()
        ) {
          const ext = path.extname(resolved).toLowerCase();
          res.writeHead(200, {
            'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
            'Cache-Control': resolved.includes(`${path.sep}assets${path.sep}`)
              ? 'public, max-age=31536000, immutable'
              : 'public, max-age=3600'
          });
          if (method === 'HEAD') res.end();
          else fs.createReadStream(resolved).pipe(res);
          return;
        }
      }

      const indexHtml = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache'
        });
        if (method === 'HEAD') res.end();
        else fs.createReadStream(indexHtml).pipe(res);
        return;
      }
    }

    sendJson(res, 404, { error: 'Route not found. Run npm run build before starting production server.' });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

const onListening = () => {
  console.log(
    `Thrifts & Fits by Hershe server running on ${IS_NUMERIC_PORT ? `http://${HOST}:${PORT}` : PORT} (database: ${db?.dialect || 'initializing'})`
  );
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.log('dist/index.html not found; building frontend bundle via Vite...');
    import('vite')
      .then(({ build }) => build({ root: ROOT_DIR }))
      .catch((buildErr) => console.error('Automatic Vite build failed:', buildErr));
  }
};

if (IS_NUMERIC_PORT && HOST && HOST !== '0.0.0.0') {
  server.listen(PORT, HOST, onListening);
} else {
  server.listen(PORT, onListening);
}
