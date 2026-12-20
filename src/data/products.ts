// Stocked products. Prices are in cents and are the single source of truth:
// the checkout function looks prices up here, so a shopper cannot change them.
// These are starter placeholders; swap in the picks from the product research
// and real photos (put images in /public/images and point `image` at them).
// Only list designs that are your own or licensed for commercial sale.

export interface Product {
  id: string;
  slug: string;
  name: string;
  collection: string;
  priceCents: number;
  summary: string;
  description: string;
  colors: string[];
  material: string;
  size: string;
  // When set, the product page asks for custom text (a name, a date).
  personalization?: { label: string; maxLength: number };
  image: string;
  featured?: boolean;
}

export const products: Product[] = [
  {
    id: 'name-keychain',
    slug: 'custom-name-keychain',
    name: 'Custom name keychain',
    collection: 'toys',
    priceCents: 900,
    summary: 'Your name or word in bold two-color letters on a sturdy keyring tab.',
    description:
      'Printed in two colors so the letters stand out. Up to 12 characters, with a metal split ring included. Makes an easy stocking stuffer or team gift.',
    colors: ['Black and white', 'Navy and gold', 'Forest and cream', 'Red and white'],
    material: 'PLA',
    size: 'About 70 x 25 x 4 mm',
    personalization: { label: 'Name or word (up to 12 characters)', maxLength: 12 },
    image: '/images/keychain.svg',
    featured: true,
  },
  {
    id: 'desk-nameplate',
    slug: 'desk-nameplate',
    name: 'Desk nameplate',
    collection: 'household',
    priceCents: 2400,
    summary: 'A clean, raised-letter nameplate for an office, classroom or workshop.',
    description:
      'Two lines of text: a name and a title. The letters are printed in a contrasting color for easy reading from across the room.',
    colors: ['Charcoal and white', 'White and black', 'Walnut and cream'],
    material: 'PLA',
    size: '200 x 50 x 45 mm',
    personalization: { label: 'Name and title, separated by a comma', maxLength: 48 },
    image: '/images/nameplate.svg',
  },
  {
    id: 'photo-lithophane',
    slug: 'photo-lithophane-night-light',
    name: 'Photo lithophane night light',
    collection: 'household',
    priceCents: 3800,
    summary: 'Your photo appears in detail when the warm LED behind it turns on.',
    description:
      'After ordering, email us the photo. We send a preview before printing. Includes a USB-powered warm white LED base.',
    colors: ['White'],
    material: 'PLA',
    size: '100 x 100 mm panel',
    image: '/images/lithophane.svg',
    featured: true,
  },
  {
    id: 'articulated-dragon',
    slug: 'articulated-dragon',
    name: 'Articulated dragon',
    collection: 'toys',
    priceCents: 2200,
    summary: 'A poseable dragon with a jointed body that wiggles and curls.',
    description:
      'Printed in one piece with moving joints, no assembly needed. Silk and color-shift filaments give it a metallic shimmer.',
    colors: ['Silk gold', 'Galaxy purple', 'Emerald', 'Rainbow silk'],
    material: 'PLA',
    size: 'About 300 mm long',
    image: '/images/dragon.svg',
    featured: true,
  },
  {
    id: 'flexi-octopus',
    slug: 'flexi-octopus',
    name: 'Flexi octopus',
    collection: 'toys',
    priceCents: 1200,
    summary: 'Eight floppy tentacles and a big grin. Hard to put down.',
    description: 'Print-in-place joints let each tentacle swing freely. A favorite desk companion.',
    colors: ['Ocean blue', 'Coral', 'Glow in the dark'],
    material: 'PLA',
    size: 'About 120 mm across',
    image: '/images/octopus.svg',
  },
  {
    id: 'gear-fidget',
    slug: 'gear-fidget-spinner',
    name: 'Gear fidget',
    collection: 'toys',
    priceCents: 1000,
    summary: 'Interlocking gears that spin together with a satisfying click.',
    description: 'Pocket-sized and quiet enough for class or meetings.',
    colors: ['Black', 'Orange', 'Teal'],
    material: 'PLA',
    size: '60 mm square',
    image: '/images/gears.svg',
  },
  {
    id: 'dice-tower',
    slug: 'castle-dice-tower',
    name: 'Castle dice tower',
    collection: 'games',
    priceCents: 3200,
    summary: 'Drop dice in the top and watch them tumble out the castle gate.',
    description: 'Fair rolls every time, with a tray that keeps dice on the table. Ships flat-packed in 3 parts.',
    colors: ['Stone gray', 'Black', 'Bronze'],
    material: 'PLA',
    size: '90 x 90 x 190 mm',
    image: '/images/dicetower.svg',
    featured: true,
  },
  {
    id: 'token-trays',
    slug: 'stackable-token-trays',
    name: 'Stackable token trays (set of 4)',
    collection: 'games',
    priceCents: 1800,
    summary: 'Scoop-bottom trays with lids for tokens, cards and coins.',
    description: 'They stack with lids on for storage and come apart for play. Ask us about inserts sized for your game.',
    colors: ['Black', 'White', 'Mixed colors'],
    material: 'PLA',
    size: '90 x 60 x 25 mm each',
    image: '/images/trays.svg',
  },
  {
    id: 'deck-box',
    slug: 'card-deck-box',
    name: 'Card deck box',
    collection: 'games',
    priceCents: 1400,
    summary: 'A snug, magnetic-lid box for a sleeved 100-card deck.',
    description: 'Hidden magnets keep the lid shut in a backpack. Add a name or a symbol on the lid for a custom version.',
    colors: ['Black', 'Forest green', 'Crimson', 'Silk blue'],
    material: 'PLA',
    size: '75 x 95 x 70 mm',
    image: '/images/deckbox.svg',
  },
  {
    id: 'hex-terrain',
    slug: 'hex-terrain-tiles',
    name: 'Hex terrain tiles (set of 12)',
    collection: 'games',
    priceCents: 2600,
    summary: 'Forest, mountain, water and field tiles for tabletop and wargames.',
    description: 'Textured, interlocking hex tiles that build a different map every game. Mix and match sets for bigger boards.',
    colors: ['Painted look (multi-color)', 'Gray primer-ready'],
    material: 'PLA',
    size: '60 mm hexes',
    image: '/images/hexes.svg',
    featured: true,
  },
  {
    id: 'phone-stand',
    slug: 'adjustable-phone-stand',
    name: 'Adjustable phone stand',
    collection: 'household',
    priceCents: 1400,
    summary: 'Three viewing angles, fits phones and small tablets, with a charging slot.',
    description: 'Folds flat for travel. Grippy feet keep it from sliding.',
    colors: ['Black', 'White', 'Sage'],
    material: 'PETG',
    size: '80 x 95 mm',
    image: '/images/phonestand.svg',
  },
  {
    id: 'cable-clips',
    slug: 'cable-clips-6-pack',
    name: 'Cable clips (6 pack)',
    collection: 'household',
    priceCents: 800,
    summary: 'Stick-on clips that keep chargers and cables from sliding off the desk.',
    description: 'Each clip holds up to three cables. Adhesive pads included.',
    colors: ['Black', 'White', 'Gray'],
    material: 'PETG',
    size: '25 mm wide',
    image: '/images/clips.svg',
  },
  {
    id: 'headphone-hook',
    slug: 'under-desk-headphone-hook',
    name: 'Under-desk headphone hook',
    collection: 'household',
    priceCents: 1200,
    summary: 'Clamps or screws under a desk edge to keep headphones off the desk.',
    description: 'Wide, rounded arm protects the headband. Fits desks up to 40 mm thick.',
    colors: ['Black', 'White'],
    material: 'PETG',
    size: '110 mm arm',
    image: '/images/hook.svg',
  },
  {
    id: 'geo-planter',
    slug: 'geometric-planter',
    name: 'Geometric planter',
    collection: 'household',
    priceCents: 1600,
    summary: 'A faceted pot with a drainage tray for succulents and small houseplants.',
    description: 'Water-tight PETG with a removable saucer.',
    colors: ['Terracotta', 'Matte white', 'Marble'],
    material: 'PETG',
    size: '100 mm wide',
    image: '/images/planter.svg',
  },
];

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug);
export const productById = (id: string) => products.find((p) => p.id === id);
export const productsIn = (collection: string) => products.filter((p) => p.collection === collection);
