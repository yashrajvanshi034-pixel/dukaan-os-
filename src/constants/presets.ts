export const POPULAR_BRANDS = [
  'Samsung',
  'Apple',
  'Vivo',
  'Oppo',
  'Redmi',
  'Realme',
  'OnePlus',
  'Motorola',
  'Nothing',
  'POCO',
  'iQOO',
];

export const RAM_OPTIONS = ['4GB', '6GB', '8GB', '12GB', '16GB'];

export const STORAGE_OPTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB'];

export const COLOUR_OPTIONS = [
  'Black',
  'White',
  'Blue',
  'Navy',
  'Green',
  'Silver',
  'Gold',
  'Titanium',
  'Purple',
];

export const MODEL_SUGGESTIONS: Record<string, string[]> = {
  Samsung: ['Galaxy A55 5G', 'Galaxy A35 5G', 'Galaxy S25 5G', 'Galaxy S24 Ultra', 'Galaxy M35 5G'],
  Apple: ['iPhone 16', 'iPhone 16 Pro', 'iPhone 15', 'iPhone 14', 'iPhone 13'],
  Vivo: ['V40 5G', 'V40 Pro 5G', 'T3 5G', 'Y200e 5G'],
  Oppo: ['Reno 12 5G', 'F27 Pro+ 5G', 'A3 Pro 5G'],
  Redmi: ['Note 14 5G', 'Note 14 Pro 5G', '13 5G', 'A3x'],
  Realme: ['Narzo 70 Pro 5G', '13 Pro+ 5G', 'GT 6T', 'P1 5G'],
  OnePlus: ['Nord CE 4 Lite', 'Nord 4 5G', '13R 5G', '12R 5G'],
  Motorola: ['Edge 50 Fusion', 'G85 5G', 'Edge 50 Pro'],
  Nothing: ['Phone (2a)', 'Phone (2a) Plus', 'CMF Phone 1'],
  POCO: ['X6 Pro 5G', 'M6 Pro 5G', 'F6 5G'],
  iQOO: ['Z9 5G', 'Z9s Pro', 'Neo 9 Pro'],
};

export const INVOICE_ACCENT_PRESETS = [
  { name: 'Dukaan Green', value: '#008A3C' },
  { name: 'Bright Green', value: '#00BA51' },
  { name: 'Forest Green', value: '#15803D' },
  { name: 'Deep Ink', value: '#111B15' },
  { name: 'Teal', value: '#0F766E' },
  { name: 'Crimson', value: '#B91C1C' },
  { name: 'Burnt Amber', value: '#B45309' },
];
