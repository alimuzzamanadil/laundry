export const DEMO_SHOPS = [
  {
    id: 'shop-freshfold-downtown',
    name: 'FreshFold Express Laundry',
    tagline: 'Same-day wash, fold & eco-friendly steam care',
    location: '420 Market Street, Downtown',
    area: 'Downtown',
    distance: '1.2 km away',
    rating: 4.9,
    reviewCount: 214,
    turnaround: '24 hrs',
    hours: '8:00 AM – 10:00 PM',
    phone: '+1 (555) 234-8910',
    badge: 'Top Rated',
    deliveryFee: 2.0,
    description:
      'Modern high-efficiency machines with hypoallergenic detergents, individual garment tagging, and express doorstep pickup.',
    categories: ['WASH', 'WASH_IRON', 'IRON', 'SPECIALTY'],
    services: [
      { category: 'WASH', name: 'Wash & Fold', price: 2.5, unit_type: 'KG', turnaround: '24 hrs' },
      { category: 'WASH_IRON', name: 'Wash & Iron', price: 3.75, unit_type: 'KG', turnaround: '24 hrs' },
      { category: 'IRON', name: 'Steam Ironing Only', price: 1.25, unit_type: 'PIECE', turnaround: '12 hrs' },
      { category: 'SPECIALTY', name: 'Bedding & Comforter', price: 18.0, unit_type: 'PIECE', turnaround: '48 hrs' },
    ],
  },
  {
    id: 'shop-sparkle-cleaners',
    name: 'Sparkle & Press Dry Cleaners',
    tagline: 'Couture dry cleaning & crisp suit tailoring care',
    location: '88 Oakridge Avenue, Midtown',
    area: 'Midtown',
    distance: '2.4 km away',
    rating: 4.8,
    reviewCount: 168,
    turnaround: '36 hrs',
    hours: '7:30 AM – 9:00 PM',
    phone: '+1 (555) 391-4420',
    badge: 'Dry Clean Specialist',
    deliveryFee: 2.5,
    description:
      'Specialized hydrocarbon and gentle wet-cleaning for silk dresses, 2-piece suits, wool coats, and formal wear.',
    categories: ['DRY_CLEAN', 'WASH_IRON', 'IRON'],
    services: [
      { category: 'DRY_CLEAN', name: 'Dry Cleaning - Suit', price: 14.0, unit_type: 'PIECE', turnaround: '36 hrs' },
      { category: 'DRY_CLEAN', name: 'Dry Cleaning - Dress', price: 16.5, unit_type: 'PIECE', turnaround: '36 hrs' },
      { category: 'WASH_IRON', name: 'Wash & Iron', price: 4.0, unit_type: 'KG', turnaround: '24 hrs' },
      { category: 'IRON', name: 'Steam Ironing Only', price: 1.5, unit_type: 'PIECE', turnaround: '12 hrs' },
    ],
  },
  {
    id: 'shop-bubblehub-westside',
    name: 'BubbleHub Neighborhood Wash',
    tagline: 'Affordable everyday laundry & bulky bedding care',
    location: '152 Westside Blvd, West End',
    area: 'West End',
    distance: '3.1 km away',
    rating: 4.7,
    reviewCount: 129,
    turnaround: '24 hrs',
    hours: '8:00 AM – 11:00 PM',
    phone: '+1 (555) 782-1190',
    badge: 'Best Value',
    deliveryFee: 1.5,
    description:
      'Family-run laundry hub equipped with oversized commercial washers for comforters, blankets, and weekly household loads.',
    categories: ['WASH', 'WASH_IRON', 'SPECIALTY', 'IRON'],
    services: [
      { category: 'WASH', name: 'Wash & Fold', price: 2.25, unit_type: 'KG', turnaround: '24 hrs' },
      { category: 'WASH_IRON', name: 'Wash & Iron', price: 3.5, unit_type: 'KG', turnaround: '24 hrs' },
      { category: 'SPECIALTY', name: 'Bedding & Comforter', price: 16.5, unit_type: 'PIECE', turnaround: '48 hrs' },
      { category: 'IRON', name: 'Steam Ironing Only', price: 1.1, unit_type: 'PIECE', turnaround: '24 hrs' },
    ],
  },
  {
    id: 'shop-velvet-atelier',
    name: 'Velvet Garment Care Atelier',
    tagline: 'Premium stain removal, dry cleaning & delicate care',
    location: '19 Parkview Plaza, Uptown',
    area: 'Uptown',
    distance: '3.8 km away',
    rating: 4.9,
    reviewCount: 95,
    turnaround: '48 hrs',
    hours: '9:00 AM – 8:30 PM',
    phone: '+1 (555) 604-7733',
    badge: 'Premium Care',
    deliveryFee: 0,
    description:
      'Hand-finished garment care with multi-stage spot treatment, breathable garment bags, and free pickup & delivery.',
    categories: ['DRY_CLEAN', 'SPECIALTY', 'IRON', 'WASH'],
    services: [
      { category: 'DRY_CLEAN', name: 'Dry Cleaning - Suit', price: 15.5, unit_type: 'PIECE', turnaround: '48 hrs' },
      { category: 'DRY_CLEAN', name: 'Dry Cleaning - Dress', price: 18.0, unit_type: 'PIECE', turnaround: '48 hrs' },
      { category: 'SPECIALTY', name: 'Bedding & Comforter', price: 19.5, unit_type: 'PIECE', turnaround: '48 hrs' },
      { category: 'IRON', name: 'Steam Ironing Only', price: 1.4, unit_type: 'PIECE', turnaround: '24 hrs' },
      { category: 'WASH', name: 'Wash & Fold', price: 2.8, unit_type: 'KG', turnaround: '24 hrs' },
    ],
  },
];

export const getShopsByService = (service) => {
  if (!service) return DEMO_SHOPS;
  return DEMO_SHOPS.filter(
    (shop) =>
      shop.categories.includes(service.category) ||
      shop.services.some((s) => s.name.toLowerCase() === service.name?.toLowerCase())
  );
};

export const getShopById = (shopId) => {
  return DEMO_SHOPS.find((shop) => shop.id === shopId) || null;
};

export const getServicePriceInShop = (shop, service) => {
  if (!shop || !service) return null;
  const exact = shop.services.find(
    (s) => s.name.toLowerCase() === service.name?.toLowerCase()
  );
  if (exact) return exact;
  return shop.services.find((s) => s.category === service.category) || null;
};
