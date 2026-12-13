// Species catalogue, gear tracks and daily quests for Tidewater Angler.
// Every species carries its own palette, size, value, habitat and fight profile,
// so the collection log, the shop and the reel minigame all read from one table.

// Bobot undian menyusut tajam tiap naik tingkat, jadi tangkapan bintang lima memang langka.
export const RARITIES = [
  { id: 'common',    label: 'Common',    color: '#b8c4ce', stars: 1, weight: 100 },
  { id: 'uncommon',  label: 'Uncommon',  color: '#7fd08a', stars: 2, weight: 46 },
  { id: 'rare',      label: 'Rare',      color: '#5fb6e8', stars: 3, weight: 18 },
  { id: 'epic',      label: 'Epic',      color: '#c792ea', stars: 4, weight: 6.5 },
  { id: 'legendary', label: 'Legendary', color: '#ffc94d', stars: 5, weight: 1.6 },
];

// timeBias: [morning, afternoon, dusk, night] multipliers.
// depth: preferred cast zone 0 shallow, 1 mid, 2 deep (-1 = anywhere).
export const SPECIES = [
  { id: 'minnow',   name: 'Pebble Minnow',       rarity: 0, kg: [0.05, 0.3],  coinsPerKg: 26,  depth: 0,  timeBias: [1.2, 1.2, 0.8, 0.4], fight: 0.35, len: 34,
    body: '#9fb6ad', belly: '#e6efe9', fin: '#7d968c', stripe: '#6d857a', pattern: 'plain' },
  { id: 'bluegill', name: 'Amber Bluegill',      rarity: 0, kg: [0.2, 0.9],   coinsPerKg: 34,  depth: 0,  timeBias: [1.2, 1.1, 1.0, 0.3], fight: 0.5,  len: 52,
    body: '#e0a458', belly: '#f7e3b8', fin: '#b97e35', stripe: '#3e6b8f', pattern: 'bars' },
  { id: 'perch',    name: 'River Perch',         rarity: 0, kg: [0.3, 1.4],   coinsPerKg: 40,  depth: 1,  timeBias: [1.1, 1.2, 0.9, 0.4], fight: 0.6,  len: 62,
    body: '#8fae5a', belly: '#eef0d2', fin: '#d97b4f', stripe: '#4c6636', pattern: 'bars' },
  { id: 'sunfish',  name: 'Dawn Sunfish',        rarity: 0, kg: [0.2, 0.8],   coinsPerKg: 38,  depth: 0,  timeBias: [1.5, 0.9, 0.7, 0.2], fight: 0.45, len: 48,
    body: '#f2c14e', belly: '#fff3cf', fin: '#e08a3c', stripe: '#c96f2e', pattern: 'spots' },
  { id: 'catfish',  name: 'Dusk Catfish',        rarity: 1, kg: [0.8, 3.6],   coinsPerKg: 52,  depth: 2,  timeBias: [0.5, 0.7, 1.5, 1.4], fight: 0.95, len: 92,
    body: '#5d6b7a', belly: '#c9d2d8', fin: '#44515e', stripe: '#39434e', pattern: 'whiskers' },
  { id: 'trout',    name: 'Silver Trout',        rarity: 1, kg: [0.5, 2.4],   coinsPerKg: 64,  depth: 1,  timeBias: [1.3, 1.0, 1.1, 0.4], fight: 0.9,  len: 78,
    body: '#b9cdd6', belly: '#f4f8f7', fin: '#e58aa0', stripe: '#e58aa0', pattern: 'spots' },
  { id: 'pike',     name: 'Mossback Pike',       rarity: 1, kg: [1.0, 4.5],   coinsPerKg: 58,  depth: 1,  timeBias: [1.0, 1.1, 1.0, 0.5], fight: 1.1,  len: 104,
    body: '#5f7d4a', belly: '#e3e8c8', fin: '#47603a', stripe: '#d9e2ae', pattern: 'spots' },
  { id: 'koi',      name: 'Coral Koi',           rarity: 2, kg: [0.6, 2.8],   coinsPerKg: 110, depth: 0,  timeBias: [1.0, 1.2, 1.2, 0.5], fight: 0.8,  len: 82,
    body: '#f4efe6', belly: '#ffffff', fin: '#e2603f', stripe: '#e2603f', pattern: 'patches' },
  { id: 'eel',      name: 'Lantern Eel',         rarity: 2, kg: [0.4, 1.8],   coinsPerKg: 130, depth: 2,  timeBias: [0.2, 0.3, 1.2, 2.0], fight: 1.0,  len: 110,
    body: '#3d5a73', belly: '#9fd8d2', fin: '#2c4356', stripe: '#ffe9a3', pattern: 'glow' },
  { id: 'carp',     name: 'Golden Carp',         rarity: 2, kg: [1.2, 5.5],   coinsPerKg: 120, depth: 2,  timeBias: [0.8, 1.0, 1.5, 0.8], fight: 1.15, len: 98,
    body: '#e8a91c', belly: '#ffe9ad', fin: '#c47f10', stripe: '#b96f08', pattern: 'scales' },
  { id: 'bass',     name: 'Storm Bass',          rarity: 2, kg: [1.0, 4.8],   coinsPerKg: 105, depth: 1,  timeBias: [1.1, 1.0, 1.3, 0.7], fight: 1.35, len: 94,
    body: '#4a6b8a', belly: '#dfe9ee', fin: '#334e66', stripe: '#22384c', pattern: 'stripe' },
  { id: 'sturgeon', name: 'Moonlight Sturgeon',  rarity: 3, kg: [3.0, 11.0],  coinsPerKg: 165, depth: 2,  timeBias: [0.3, 0.4, 1.4, 1.8], fight: 1.6,  len: 138,
    body: '#8d9bb5', belly: '#e8ecf4', fin: '#66748f', stripe: '#f2f5fb', pattern: 'plates' },
  { id: 'salmon',   name: 'Ember Salmon',        rarity: 3, kg: [2.0, 7.5],   coinsPerKg: 180, depth: 1,  timeBias: [1.2, 0.8, 1.6, 0.5], fight: 1.7,  len: 116,
    body: '#d96a4a', belly: '#f7dcc8', fin: '#a84a30', stripe: '#7e3520', pattern: 'spots' },
  { id: 'arowana',  name: 'Crystal Arowana',     rarity: 4, kg: [1.5, 6.0],   coinsPerKg: 340, depth: 2,  timeBias: [0.5, 0.6, 1.8, 1.2], fight: 1.9,  len: 122,
    body: '#bfe6f2', belly: '#ffffff', fin: '#7fc4de', stripe: '#e8fbff', pattern: 'scales' },
  { id: 'king',     name: 'Old King of the Tide', rarity: 4, kg: [6.0, 18.0], coinsPerKg: 300, depth: 2,  timeBias: [0.4, 0.5, 1.6, 1.5], fight: 2.3,  len: 168,
    body: '#7a5aa0', belly: '#e6d9f2', fin: '#5a3f7d', stripe: '#ffc94d', pattern: 'crown' },
];

// Four upgrade tracks, three tiers each. `effect` text is shown in the shop and
// every number is wired into the simulation in main.js.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod', tiers: [
    { name: 'Bamboo Rod',    price: 0,   reelRate: 13, hookWindow: 0.95, blurb: 'Reel speed 13/s' },
    { name: 'Carbon Rod',    price: 140, reelRate: 18, hookWindow: 1.10, blurb: 'Reel speed 18/s, wider hook window' },
    { name: 'Titanium Rod',  price: 380, reelRate: 24, hookWindow: 1.30, blurb: 'Reel speed 24/s, widest hook window' } ] },
  { id: 'line', name: 'Line', icon: 'line', tiers: [
    { name: 'Cotton Line',   price: 0,   tensionCap: 100, blurb: 'Snaps at 100 tension' },
    { name: 'Braided Line',  price: 110, tensionCap: 118, blurb: 'Snaps at 118 tension' },
    { name: 'Spider-Silk Line', price: 320, tensionCap: 140, blurb: 'Snaps at 140 tension' } ] },
  { id: 'bait', name: 'Bait', icon: 'bait', tiers: [
    { name: 'Garden Worms',  price: 0,   biteSpeed: 1.0,  rarityBoost: 1.0,  blurb: 'Fish bite at a natural pace' },
    { name: 'River Shrimp',  price: 90,  biteSpeed: 1.45, rarityBoost: 1.25, blurb: 'Bites 45% sooner, rarer fish' },
    { name: 'Glow Bait',     price: 240, biteSpeed: 1.9,  rarityBoost: 1.6,  blurb: 'Bites 90% sooner, much rarer fish' } ] },
  { id: 'lure', name: 'Lure', icon: 'lure', tiers: [
    { name: 'Wooden Lure',   price: 0,   sizeBoost: 1.0,  valueBoost: 1.0,  blurb: 'Honest, plain and cheerful' },
    { name: 'Brass Spinner', price: 160, sizeBoost: 1.18, valueBoost: 1.15, blurb: 'Fish 18% heavier, +15% coins' },
    { name: 'Moonstone Lure', price: 420, sizeBoost: 1.4, valueBoost: 1.35, blurb: 'Fish 40% heavier, +35% coins' } ] },
];

export const QUESTS = [
  { id: 'catch5',  text: 'Catch 5 fish today',        target: 5,   reward: 80,  metric: 'caught' },
  { id: 'rare1',   text: 'Land a Rare or better fish', target: 1,  reward: 120, metric: 'rare' },
  { id: 'earn400', text: 'Earn 400 coins today',      target: 400, reward: 150, metric: 'earned' },
];

export function speciesById(id) { return SPECIES.find(s => s.id === id); }

// Weighted pick honouring cast depth, time of day and bait quality.
export function pickSpecies(rng, depthZone, dayPhase, rarityBoost) {
  let total = 0;
  const weights = SPECIES.map(sp => {
    let w = RARITIES[sp.rarity].weight * sp.timeBias[dayPhase];
    if (sp.depth === depthZone) w *= 2.1;
    else if (sp.depth >= 0 && Math.abs(sp.depth - depthZone) === 2) w *= 0.35;
    if (sp.rarity >= 2) w *= rarityBoost;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// Bell-ish weight inside the species range, scaled by the lure.
export function rollWeight(rng, sp, sizeBoost) {
  const t = (rng() + rng() + rng()) / 3;
  const kg = (sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(t, 1.25)) * sizeBoost;
  return Math.round(kg * 100) / 100;
}

export function fishValue(sp, kg, valueBoost) {
  return Math.max(4, Math.round(sp.coinsPerKg * Math.pow(kg, 0.82) * valueBoost));
}
