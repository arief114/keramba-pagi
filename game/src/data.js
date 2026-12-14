// Keramba Pagi — the market data: 24 named lake species with base prices,
// three baits that choose your target before you cast, three keramba spots
// at three depths, and the morning shop. Prices drift every market hour, so
// the ledger on screen is always a live decision: sell now, or fish on?

export const SPECIES = [
  // name, base price (coins), weight kg range, depth 0 shallow/1 mid/2 deep, rarity, colour, fight
  ['Wader Pari', 4, [0.05, 0.2], 0, 1, '#c8d86a', 0.2],
  ['Uceng', 5, [0.05, 0.25], 0, 1, '#b7c95e', 0.2],
  ['Sepat Rawa', 6, [0.1, 0.3], 0, 1, '#9fc4a8', 0.25],
  ['Betok', 9, [0.1, 0.4], 0, 1, '#7fae7a', 0.35],
  ['Nila Merah', 14, [0.3, 1.2], 1, 1, '#e88a7a', 0.45],
  ['Mujair', 12, [0.3, 1.0], 1, 1, '#8fa3b8', 0.4],
  ['Tawes', 16, [0.4, 1.4], 1, 2, '#d9c27a', 0.5],
  ['Nilem', 18, [0.4, 1.5], 1, 2, '#cbb26a', 0.5],
  ['Bader', 20, [0.5, 1.8], 1, 2, '#e0d29a', 0.55],
  ['Mas Kancra', 26, [0.6, 2.5], 1, 2, '#e8b34b', 0.65],
  ['Gurame', 34, [0.8, 3.0], 1, 3, '#a8b8c8', 0.7],
  ['Gabus', 30, [0.7, 2.8], 0, 3, '#6a8a6a', 0.75],
  ['Lele Dumbo', 22, [0.6, 3.2], 2, 2, '#5a6a7a', 0.7],
  ['Patin', 28, [0.8, 4.0], 2, 2, '#9ab0c0', 0.75],
  ['Baung', 38, [0.8, 3.5], 2, 3, '#8a7a5a', 0.85],
  ['Jambal', 42, [1.0, 4.5], 2, 3, '#7a8a9a', 0.9],
  ['Senggaringan', 36, [0.5, 2.0], 2, 3, '#b89a6a', 0.8],
  ['Lundu', 24, [0.3, 1.2], 2, 2, '#a89a7a', 0.6],
  ['Keting', 15, [0.2, 0.8], 2, 1, '#c0b090', 0.45],
  ['Belida', 55, [0.8, 3.0], 2, 4, '#d8d8e0', 0.95],
  ['Koi Kumpay', 70, [0.5, 2.0], 0, 4, '#f0f0f0', 0.6],
  ['Arwana Emas', 120, [0.8, 2.5], 0, 5, '#f5c542', 1.1],
  ['Tapah', 85, [2.0, 8.0], 2, 5, '#6a7a6a', 1.2],
  ['Sidat Kembang', 64, [0.5, 2.2], 2, 4, '#4a5a4a', 1.0],
].map(([name, price, kg, depth, rarity, colour, fight], i) => ({
  id: i, name, price, kg, depth, rarity, colour, fight,
}));

export const BAITS = [
  { name: 'Cacing Tanah', price: 1, note: 'semua ikan mau', boost: [1, 1, 1] },
  { name: 'Pelet Keramba', price: 3, note: 'nila · mas · gurame', boost: [0.6, 2.2, 0.7] },
  { name: 'Udang Hidup', price: 6, note: 'baung · belida · tapah', boost: [0.5, 0.8, 2.6] },
];

export const SPOTS = [
  { name: 'Tepi Keramba', depth: 0, note: 'dangkal, cepat' },
  { name: 'Tengah Danau', depth: 1, note: 'nila & mas' },
  { name: 'Palung Dalam', depth: 2, note: 'lele & raksasa' },
];

export const UPGRADES = [
  { key: 'rod', name: 'Joran Bambu→Karbon', prices: [40, 90, 180], note: 'zona tension lebih lebar' },
  { key: 'line', name: 'Senar Kuat', prices: [35, 80, 160], note: 'ikan besar tak putus' },
  { key: 'basket', name: 'Keranjang Besar', prices: [30, 70, 140], note: 'tampung lebih banyak' },
];

export const DAYS = [
  { quota: 60, label: 'Hari 1 · Pasar Buka' },
  { quota: 110, label: 'Hari 2 · Warung Minta Nila' },
  { quota: 170, label: 'Hari 3 · Tengkulak Datang' },
  { quota: 250, label: 'Hari 4 · Pesta Danau' },
  { quota: 360, label: 'Hari 5 · Lelang Pagi' },
  { quota: 500, label: 'Hari 6 · Raja Keramba' },
];
