// Custom print pricing. These numbers are starting placeholders: set your own
// before launch. The same table prices quotes in the browser and on the
// server, so what the customer sees is what they pay.

export interface Material {
  id: string;
  name: string;
  densityGPerCm3: number;
  centsPerGram: number;
  note: string;
  colors: string[];
}

export const materials: Material[] = [
  {
    id: 'pla',
    name: 'PLA',
    densityGPerCm3: 1.24,
    centsPerGram: 10,
    note: 'Best for decor, models and indoor parts. Widest color range.',
    colors: ['Black', 'White', 'Gray', 'Red', 'Blue', 'Green', 'Orange', 'Yellow'],
  },
  {
    id: 'petg',
    name: 'PETG',
    densityGPerCm3: 1.27,
    centsPerGram: 12,
    note: 'Tougher and more heat tolerant. Good for functional and outdoor parts.',
    colors: ['Black', 'White', 'Clear', 'Gray'],
  },
  {
    id: 'asa',
    name: 'ASA',
    densityGPerCm3: 1.07,
    centsPerGram: 16,
    note: 'UV and weather resistant. For car parts and anything left outside.',
    colors: ['Black', 'White'],
  },
  {
    id: 'tpu',
    name: 'TPU (flexible)',
    densityGPerCm3: 1.21,
    centsPerGram: 18,
    note: 'Rubber-like. For gaskets, bumpers, grips and phone cases.',
    colors: ['Black', 'Clear'],
  },
];

export interface Strength {
  id: string;
  name: string;
  // Share of the model's solid volume that ends up as plastic once walls and
  // infill are counted. An estimate; tune it against real slicer results.
  fill: number;
  note: string;
}

export const strengths: Strength[] = [
  { id: 'light', name: 'Light', fill: 0.35, note: 'Display pieces' },
  { id: 'standard', name: 'Standard', fill: 0.45, note: 'Most parts' },
  { id: 'strong', name: 'Strong', fill: 0.65, note: 'Brackets, mounts, tools' },
  { id: 'solid', name: 'Solid', fill: 1, note: 'Maximum strength' },
];

export const pricing = {
  setupCents: 500, // per order line: file prep, bed prep, removal
  centsPerPrintHour: 150, // machine time
  gramsPerHour: 14, // average printing speed, used to estimate time
  minimumOrderCents: 1500,
  // Volume discount on quantity of the same part.
  quantityBreaks: [
    { min: 10, discount: 0.15 },
    { min: 5, discount: 0.1 },
    { min: 2, discount: 0.05 },
  ],
  maxQuantity: 100,
  // Largest part the printers can make, in millimetres.
  buildVolumeMm: { x: 256, y: 256, z: 256 },
  maxFileBytes: 50 * 1024 * 1024,
};

// 3D design service: we model a part from an idea, photos or measurements.
// Placeholder rates; design time is quoted before any work starts.
export const design = {
  hourlyCents: 4000,
  tiers: [
    {
      id: 'simple',
      name: 'Simple part',
      fromCents: 2500,
      examples: 'Spacers, knobs, brackets, caps, adapters, name signs',
      detail: 'Basic shapes from a few measurements. Usually ready to print in 1 to 2 days.',
    },
    {
      id: 'standard',
      name: 'Fitted part',
      fromCents: 6000,
      examples: 'Replacement parts, enclosures, mounts, organizers, game inserts',
      detail: 'Parts that must fit something else. We may print a quick test piece to check fit.',
    },
    {
      id: 'complex',
      name: 'Complex or artistic',
      fromCents: 0, // quoted per job
      examples: 'Multi-part assemblies, figurines, logos in 3D, product prototypes',
      detail: 'Quoted after we talk through the details. Often done in stages with check-ins.',
    },
  ],
  // What customers can ask for on the request form.
  services: [
    { id: 'design-print', label: 'Design it and print it' },
    { id: 'design-only', label: 'Design the 3D file only' },
    { id: 'print-file', label: 'Print a file I already have' },
  ],
};
