export interface Collection {
  slug: string;
  name: string;
  tagline: string;
  blurb: string;
  // Phrase used in the page title, written for search.
  seo: string;
  image: string;
  // Accent colour for this category's tile and header.
  color: string;
}

export const collections: Collection[] = [
  {
    slug: 'toys',
    name: 'Toys',
    tagline: 'Wiggle, flex, spin',
    blurb: 'Gutenbuddies, articulated dragons, flexi critters, fidgets and name keychains that move straight off the printer.',
    seo: '3D printed toys, fidgets and articulated animals',
    image: '/images/dragon.svg',
    color: '#7b5cd6',
  },
  {
    slug: 'games',
    name: 'Games',
    tagline: 'Better game nights',
    blurb: 'Dice towers, token trays and board game organizers that make setup faster and the table tidier.',
    seo: '3D printed dice towers and board game accessories',
    image: '/images/dicetower.svg',
    color: '#d0573a',
  },
  {
    slug: 'household',
    name: 'Household',
    tagline: 'Small fixes, big difference',
    blurb: 'Stands, hooks, cable clips, planters, nameplates and night lights for the home and office.',
    seo: '3D printed home gadgets, organizers and decor',
    image: '/images/planter.svg',
    color: '#2f8f5b',
  },
];

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);
