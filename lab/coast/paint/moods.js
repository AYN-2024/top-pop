// The five moods of the coast. Colours only: the shapes are in painter.js, the movement in ../coast.js.
// sky: top, middle, at the horizon. sea: at the horizon, middle, behind the play. The last one stays dark on purpose:
// every fish colour has to stand out from it by 3 to 1 (paint/contrast.js checks that).
(function (root) {
  const MOODS = [
    { id: 'spring', name: 'Spring', sky: ['#1d8f96', '#7cc4ae', '#f3e6b4'], sun: ['#ffb052', '#ff9440'], sunAt: [.76, .47, 23], cloud: '#fff6dc', haze: '#e9e6bd',
      far: ['#7fb3a4', '#c4d6a8', '#5d9a94'], mid: ['#8fbb7e', '#c6d58c', '#5f9a76'], tree: ['#17524a', '#2f7d50', '#7db657'], grass: ['#3c7f45', '#6fae4a', '#b9d765'], rock: ['#d9a968', '#f6d99a', '#9a6a4c', '#5d4844'],
      bloom: ['#f58fb0', '#fff0ea'], bloomy: .16, snow: 0, meadow: ['#fff3c0', '#ffd54a', '#ff9db6'], trunk: '#4c3038', sea: ['#58bcae', '#1b8284', '#063d48'], glint: '#e6f7dc', foam: '#1fa39b', stone: ['#0f5058', '#17646a', '#0a3c47', '#06262f'], air: 'petal' },
    { id: 'summer', name: 'Summer', sky: ['#0d5cb0', '#4ba6dc', '#d6f0ee'], sun: ['#fff9d8', '#fff1a8'], sunAt: [.72, .36, 21], cloud: '#ffffff', haze: '#d3eef0',
      far: ['#79b4c4', '#d6e3cd', '#5795b0'], mid: ['#9dc2a4', '#efe6bf', '#5f9f9f'], tree: ['#0f4a43', '#1f6e48', '#4f9a49'], grass: ['#5c8a3a', '#93a945', '#d9cb62'], rock: ['#e4b36c', '#ffe6ac', '#a8704a', '#5a4a52'],
      bloom: ['#ffffff', '#ffffff'], bloomy: 0, snow: 0, meadow: ['#ffe58a'], trunk: '#4c3230', sea: ['#3fc0d0', '#0f86b0', '#063a63'], glint: '#e4fbff', foam: '#1a9cc4', stone: ['#10486a', '#185c80', '#0a3553', '#062238'], air: '' },
    { id: 'autumn', name: 'Autumn', sky: ['#b23f36', '#e88a55', '#ffdc98'], sun: ['#fff0bc', '#ffd88a'], sunAt: [.74, .66, 27], cloud: '#ffe7bd', haze: '#ffd59a',
      far: ['#c98a6c', '#f3c184', '#a5686a'], mid: ['#cf8a4c', '#f0ba62', '#a0603f'], tree: ['#7a1f26', '#c93a28', '#f58a34'], grass: ['#9a5a2c', '#cf8636', '#f0b94c'], rock: ['#d39a60', '#ffdb9a', '#935648', '#54343f'],
      bloom: ['#ffc043', '#ff7a2e'], bloomy: .25, snow: 0, meadow: ['#ffd166', '#e2502c'], trunk: '#432532', sea: ['#d59a78', '#74646e', '#2b3448'], glint: '#ffe9bd', foam: '#5f8f98', stone: ['#3b3c50', '#4d4a5c', '#2a2d40', '#1a1b2b'], air: 'leaf' },
    { id: 'winter', name: 'Winter', sky: ['#14264f', '#456a94', '#c3dbe4'], sun: ['#fffdf0', '#eef6ff'], sunAt: [.76, .40, 20], cloud: '#dcebf4', haze: '#bcd6e2',
      far: ['#6d93b0', '#f1f8fb', '#4a7195'], mid: ['#8fb0c4', '#f4fafc', '#5b83a0'], tree: ['#1f4a5c', '#38707c', '#e9f4f8'], grass: ['#9fc0d2', '#dcebf2', '#ffffff'], rock: ['#b39a86', '#ead9c0', '#6f6470', '#3d4358'],
      bloom: ['#ffffff', '#ffffff'], bloomy: 0, snow: 1, meadow: [], trunk: '#33303f', sea: ['#7ba6bc', '#345f84', '#13294c'], glint: '#eef8ff', foam: '#5f93b4', stone: ['#23385c', '#2f4870', '#182947', '#0e1a30'], air: 'snow' },
    // First bloom: the snow is still on the mountains and in the grass, and the bare trees flower before they have a leaf.
    { id: 'bloom', name: 'First bloom', sky: ['#7c3f86', '#ea7f98', '#ffe0c4'], sun: ['#fff7d6', '#ffe9b4'], sunAt: [.70, .72, 25], cloud: '#ffeae4', haze: '#ffd9c8',
      far: ['#a98bb0', '#fff1ee', '#8069a0'], mid: ['#b79aa8', '#f3d9cf', '#8a739a'], tree: ['#b8487c', '#f08cae', '#fff0f2'], grass: ['#6f8f6a', '#a5b77c', '#f4f1ea'], rock: ['#cf9d88', '#ffdcc0', '#8a5a70', '#4b3853'],
      bloom: ['#ff7fa6', '#ffffff'], bloomy: 1, snow: .35, meadow: ['#ffffff', '#ff9dbb'], trunk: '#40263a', sea: ['#e3a2ad', '#7d5a86', '#33234f'], glint: '#fff0e6', foam: '#8f78ae', stone: ['#46355f', '#584475', '#32264a', '#1f1832'], air: 'petal' },
  ];
  // one picture for each mood, all layers under each other. y0 = where the layer starts, h = its height, base = its waterline, in game units. P = how wide before it repeats.
  const SHEET = { P: 600, PAD: 2, K: 3.4, rows: { cloudA: { h: 34, base: 17 }, cloudB: { h: 26, base: 13 }, far: { h: 90, base: 88 }, mid: { h: 58, base: 54 }, isles: { h: 72, base: 57 }, island: { h: 124, base: 92 }, near: { h: 32, base: 18 } } };
  let y = 0; for (const k in SHEET.rows) { SHEET.rows[k].y0 = y; y += SHEET.rows[k].h + 2; } SHEET.H = y;
  root.MOODS = MOODS; root.SHEET = SHEET; if (typeof module !== 'undefined') module.exports = { MOODS, SHEET };
})(typeof window !== 'undefined' ? window : globalThis);
