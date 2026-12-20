// One place for the business details used across every page, the SEO tags
// and the structured data search engines read. Replace the placeholders
// once the business name and domain are chosen.
export const site = {
  name: 'Printsmith',
  tagline: 'Gutenberg printed words. We print everything else.',
  description: 'Custom 3D printing, 3D design and printed goods from St. Johnsbury, Vermont',
  url: 'https://example.com', // the store's domain once registered
  email: 'orders@example.com',
  phone: '',
  address: {
    locality: 'St. Johnsbury',
    region: 'VT',
    postalCode: '05819',
    country: 'US',
  },
  geo: { lat: 44.4192, lng: -72.0151 },
  serviceArea: ['Vermont', 'New Hampshire', 'Maine', 'Massachusetts', 'New York'],
  pickup: 'Free local pickup in St. Johnsbury by appointment',
  turnaround: 'Most custom orders ship in 3 to 7 business days',
  freeShippingOverCents: 5000,
};

export type Site = typeof site;
