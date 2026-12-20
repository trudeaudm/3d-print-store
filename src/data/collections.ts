export interface Collection {
  slug: string;
  name: string;
  blurb: string;
  // Phrase used in the page title and description, written for search.
  seo: string;
}

export const collections: Collection[] = [
  {
    slug: 'personalized',
    name: 'Personalized gifts',
    blurb: 'Name keychains, desk nameplates, lithophanes and cake toppers, printed with your words.',
    seo: 'Personalized 3D printed gifts',
  },
  {
    slug: 'fidgets-and-toys',
    name: 'Fidgets and toys',
    blurb: 'Articulated animals, flexi critters and fidgets that move straight off the printer.',
    seo: '3D printed fidget toys and articulated animals',
  },
  {
    slug: 'tabletop-and-games',
    name: 'Tabletop and games',
    blurb: 'Board game organizers, dice towers and token trays that make game night tidier.',
    seo: '3D printed board game inserts and dice towers',
  },
  {
    slug: 'home-and-desk',
    name: 'Home and desk',
    blurb: 'Device stands, cable clips, hooks and planters that solve small everyday problems.',
    seo: '3D printed desk organizers and home gadgets',
  },
];

export const collectionBySlug = (slug: string) => collections.find((c) => c.slug === slug);
