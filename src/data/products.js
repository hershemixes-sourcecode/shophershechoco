export const HERO_PRODUCT = {
  id: 'hero-signature',
  category: 'Signature Edition',
  categoryKey: 'bowler',
  badgeTag: 'NEW',
  name: 'Sculpted Blush Bowler',
  year: '2023',
  price: 'HK$1,480.00',
  rating: 5,
  reviews: 128,
  image: '/images/hero-pink-bag.png',
  cardGradient:
    'radial-gradient(circle at 50% 35%, #fff6f8 0%, #f5d8e2 58%, #e9c3d4 100%)',
  material: 'Full-grain Italian calfskin in Satin Blush & Gloss Rose',
  dimensions: '32 cm × 21 cm × 14 cm',
  description:
    'Each Hershe brand product is the perfect combination of research and refinement. Engineered with anatomical seam panelling and seamless integrated twin handles.'
};

export const ARRIVAL_PRODUCTS = [
  {
    id: 'wireframes-chrome',
    badge: 'Iterate',
    badgeTag: 'BESTSELLER',
    categoryKey: 'chrome',
    name: 'Wireframes',
    fullName: 'Wireframes Chrome Bowler',
    subtitle: '2023',
    price: 'HK$1,650.00',
    rating: 5,
    reviews: 96,
    tab: 'NEW ARRIVALS',
    image: '/images/bag-black-chrome.png',
    cardGradient:
      'radial-gradient(circle at 50% 35%, #f5f6f8 0%, #dfe2ea 60%, #cfd4e0 100%)',
    material: 'Mirror-anodized gunmetal shell with brushed chrome inlay',
    dimensions: '30 cm × 20 cm × 13 cm',
    description:
      'Architectural study in reflective contrast. Sculpted dark chrome housing paired with precision-milled silver hardware rings and structured twin handles.'
  },
  {
    id: 'prototypes-white',
    badge: 'Iterate',
    badgeTag: null,
    categoryKey: 'archive',
    name: 'Prototypes',
    fullName: 'Prototypes Pearl Bag',
    subtitle: '2023',
    price: 'HK$1,520.00',
    rating: 5,
    reviews: 74,
    tab: "Bloggers' Choice",
    image: '/images/bag-white-silver.png',
    cardGradient:
      'radial-gradient(circle at 50% 35%, #faf8ff 0%, #e7e1f7 58%, #d8d2f2 100%)',
    material: 'Pearlized ice-white nappa leather with raised tonal piping',
    dimensions: '33 cm × 20 cm × 14 cm',
    description:
      'Pure sculptural form explored through layered contour seams in luminous pearl-white calfskin, balanced for effortless daily carry.'
  },
  {
    id: 'handoff-pink',
    badge: 'Iterate',
    badgeTag: 'NEW',
    categoryKey: 'dome',
    name: 'Handoff',
    fullName: 'Handoff Pastel Dome',
    subtitle: '2023',
    price: 'HK$1,440.00',
    rating: 5,
    reviews: 88,
    tab: 'Bestsellers',
    image: '/images/bag-pastel-pink.png',
    cardGradient:
      'radial-gradient(circle at 50% 35%, #fff5f2 0%, #f6dcd6 58%, #ecc5c0 100%)',
    material: 'Soft pastel rose calfskin with contrast gusset zip channel',
    dimensions: '31 cm × 19 cm × 15 cm',
    description:
      'Refined dome silhouette wrapped in petal-seamed pastel leather with a full-perimeter contrast zipper gusset and single arched top handle.'
  }
];

export const VISION_SHOWCASE_PRODUCTS = [
  HERO_PRODUCT,
  ARRIVAL_PRODUCTS[0],
  ARRIVAL_PRODUCTS[1],
  ARRIVAL_PRODUCTS[2],
  {
    id: 'lilac-mist-bowler',
    category: 'Atelier Colorway',
    categoryKey: 'archive',
    badgeTag: null,
    name: 'Iris Mist Bowler',
    fullName: 'Iris Mist Sculpted Bag',
    subtitle: '2023',
    year: '2023',
    price: 'HK$1,540.00',
    rating: 5,
    reviews: 110,
    image: '/images/bag-lilac-mist.png',
    cardGradient:
      'radial-gradient(circle at 50% 35%, #f9f6ff 0%, #e4dcf8 58%, #d4caec 100%)',
    material: 'Iridescent lavender-mist Italian calfskin with anatomical panelling',
    dimensions: '32 cm × 21 cm × 14 cm',
    description:
      'Limited pastel-iris colorway of our signature sculpted bowler, uniting soft architectural geometry with featherlight balance.'
  },
  {
    id: 'plisse-mini-duo',
    category: 'Capsule Edition',
    categoryKey: 'pouches',
    badgeTag: 'BESTSELLER',
    name: 'Plissé Mini Pouches',
    fullName: 'Plissé Metallic Duo',
    subtitle: '2023',
    year: '2023',
    price: 'HK$1,180.00',
    rating: 5,
    reviews: 64,
    image: '/images/editorial-twin-bags.jpg',
    fullBleed: true,
    cardGradient:
      'radial-gradient(circle at 50% 40%, #f2e4ec 0%, #dec7d4 100%)',
    material: 'Metallic rose-pink pleated calfskin with ruffled silk organza crown',
    dimensions: '18 cm × 16 cm × 10 cm',
    description:
      'Sculptural evening pouch duo pairing high-shine micro-pleated rose leather with ethereal white organza drawstring closures.'
  }
];

export const SHOP_CATEGORIES = [
  {
    key: 'bowler',
    title: 'BOWLER BAGS',
    image: '/images/hero-pink-bag.png',
    bg: 'linear-gradient(145deg, #f8dde4 0%, #efc4d0 100%)'
  },
  {
    key: 'chrome',
    title: 'CHROME SERIES',
    image: '/images/bag-black-chrome.png',
    bg: 'linear-gradient(145deg, #f2e2d4 0%, #e5cebc 100%)'
  },
  {
    key: 'pouches',
    title: 'MINI POUCHES',
    image: '/images/editorial-twin-bags.jpg',
    fullBleed: true,
    bg: 'linear-gradient(145deg, #fbdbe6 0%, #f4c3d4 100%)'
  },
  {
    key: 'dome',
    title: 'DOME & TOTE',
    image: '/images/bag-pastel-pink.png',
    bg: 'linear-gradient(145deg, #f3eae3 0%, #e7d9ce 100%)'
  },
  {
    key: 'archive',
    title: 'ATELIER ARCHIVE',
    image: '/images/bag-lilac-mist.png',
    bg: 'linear-gradient(145deg, #f9e1eb 0%, #edd0e5 100%)'
  }
];
