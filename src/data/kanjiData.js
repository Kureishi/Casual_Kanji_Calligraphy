import allKanjiList from './allKanjiDatabase.js';
import { STROKE_PATHS_DB } from './strokePathsDB.js';

// Quick lookup map by kanji character for instant retrieval and custom additions
const ALL_KANJI_MAP = new Map();
allKanjiList.forEach((item) => {
  ALL_KANJI_MAP.set(item.k, item);
});

export const KANJI_DATA = allKanjiList.map((item, idx) => {
  const dbEntry = STROKE_PATHS_DB[item.k];
  const strokePaths = dbEntry ? dbEntry.paths : [];
  const strokePoints = dbEntry ? dbEntry.points : [];
  const hasAccuratePaths = !!dbEntry;

  // Normalize example vocabularies (handling {w,r,m} from database or {word,reading,meaning})
  const rawExamples = item.ex || [];
  const examples = rawExamples.length > 0
    ? rawExamples.map((e) => ({
        word: e.w || e.word || item.k,
        reading: e.r || e.reading || (item.o ? item.o.split(', ')[0] : item.k),
        meaning: e.m || e.meaning || item.m
      }))
    : [
        {
          word: item.k,
          reading: item.o ? item.o.split(', ')[0] : (item.u ? item.u.split(', ')[0] : item.k),
          meaning: item.m
        }
      ];

  return {
    id: `kanji_${item.k}_${idx}`,
    kanji: item.k,
    jlpt: item.l,
    grade: item.g || null,
    strokes: item.s,
    timeAllowed: Math.round(10 + item.s * 2.8),
    meaning: item.m,
    onyomi: item.o || '—',
    kunyomi: item.u || '—',
    radicals: '部首',
    examples,
    strokePaths,
    strokePoints,
    hasAccuratePaths
  };
});

// Helper to parse readings into individual speakable tokens
export function parseReadings(readingStr) {
  if (!readingStr || readingStr === '—') return [];
  return readingStr
    .split(/[,、/]/)
    .map((r) => r.trim())
    .filter(Boolean);
}

// DYNAMIC KANJI CREATOR UTILITY
export function createCustomKanji(kanjiChar, level = 'N5', meaning = '', onyomi = '', kunyomi = '') {
  const existing = ALL_KANJI_MAP.get(kanjiChar);
  const strokes = existing ? existing.s : Math.max(1, kanjiChar.length > 0 ? getStrokeEstimate(kanjiChar) : 5);
  const resolvedMeaning = meaning || (existing ? existing.m : 'Custom Kanji');
  const resolvedOnyomi = onyomi || (existing ? existing.o : '');
  const resolvedKunyomi = kunyomi || (existing ? existing.u : '');
  const resolvedLevel = existing && existing.l ? existing.l : level;

  const id = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;

  const dbEntry = STROKE_PATHS_DB[kanjiChar];
  const strokePaths = dbEntry ? dbEntry.paths : [];
  const strokePoints = dbEntry ? dbEntry.points : [];

  return {
    id,
    kanji: kanjiChar,
    jlpt: resolvedLevel,
    strokes,
    timeAllowed: Math.round(10 + strokes * 2.8),
    meaning: resolvedMeaning,
    onyomi: resolvedOnyomi || '—',
    kunyomi: resolvedKunyomi || '—',
    radicals: '部首',
    examples: (existing && existing.ex && existing.ex.length > 0)
      ? existing.ex.map((e) => ({
          word: e.w || e.word || kanjiChar,
          reading: e.r || e.reading || (resolvedOnyomi ? resolvedOnyomi.split(', ')[0] : kanjiChar),
          meaning: e.m || e.meaning || resolvedMeaning
        }))
      : [
          { word: kanjiChar, reading: resolvedOnyomi || resolvedKunyomi || 'かんじ', meaning: resolvedMeaning }
        ],
    strokePaths,
    strokePoints,
    hasAccuratePaths: !!dbEntry
  };
}

function getStrokeEstimate(char) {
  const charCode = char.charCodeAt(0);
  return Math.max(1, Math.min(30, Math.floor((charCode % 15) + 3)));
}

export const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1', 'Outliers'];

export const THEMES = [
  { id: 'washi', name: 'Classic Washi Paper (和紙)', bgClass: 'bg-washi', textColor: '#2b2622', gridColor: 'rgba(120, 100, 80, 0.2)' },
  { id: 'echizen', name: 'Echizen Gold-Fleck Washi (越前金箔和紙)', bgClass: 'bg-echizen-washi', textColor: '#2e261d', gridColor: 'rgba(150, 120, 70, 0.22)' },
  { id: 'torinoko', name: 'Torinoko Silk Paper (鳥の子紙)', bgClass: 'bg-torinoko', textColor: '#24211e', gridColor: 'rgba(130, 110, 85, 0.18)' },
  { id: 'gasen', name: 'Gasen-shi Raw Washi (画仙紙)', bgClass: 'bg-gasenshi', textColor: '#1f1e1c', gridColor: 'rgba(110, 100, 90, 0.2)' },
  { id: 'slate', name: 'Dark Zen Slate (玄武)', bgClass: 'bg-slate-zen', textColor: '#f2eae1', gridColor: 'rgba(255, 255, 255, 0.15)' },
  { id: 'shikkoku', name: 'Shikkoku Lacquer (漆黒漆板)', bgClass: 'bg-shikkoku-lacquer', textColor: '#fbf7ee', gridColor: 'rgba(212, 175, 55, 0.2)' },
  { id: 'gold', name: 'Gold Leaf Board (金箔色紙)', bgClass: 'bg-gold-leaf', textColor: '#3a2e1e', gridColor: 'rgba(160, 120, 40, 0.25)' },
  { id: 'indigo', name: 'Indigo Textile (藍染)', bgClass: 'bg-indigo-dye', textColor: '#edf4ff', gridColor: 'rgba(180, 210, 255, 0.2)' },
  { id: 'crimson', name: 'Crimson Lacquer (朱漆)', bgClass: 'bg-crimson-lacquer', textColor: '#fff5f0', gridColor: 'rgba(255, 200, 180, 0.25)' },
  { id: 'white', name: 'Plain Modern White (純白)', bgClass: 'bg-pure-white', textColor: '#111827', gridColor: 'rgba(0, 0, 0, 0.1)' }
];

export const INK_COLORS = [
  { id: 'sumi', name: '濃墨 Deep Black Sumi', color: '#161412', alpha: 0.95 },
  { id: 'vermilion', name: '朱墨 Vermilion Cinnabar', color: '#c23616', alpha: 0.92 },
  { id: 'gold', name: '金泥 Liquid Gold Metallic', color: '#d4af37', alpha: 0.96 },
  { id: 'white', name: '白墨 Pure White Gouache', color: '#fcfbf7', alpha: 0.95 },
  { id: 'silver', name: '銀泥 Liquid Silver', color: '#c5cbce', alpha: 0.93 },
  { id: 'indigo', name: '青墨 Indigo Pine-Soot', color: '#1a2e40', alpha: 0.92 },
  { id: 'walnut', name: '茶墨 Warm Walnut Umber', color: '#3e2723', alpha: 0.92 },
  { id: 'pine', name: '松煙 Pine Smoke Green', color: '#14532d', alpha: 0.9 }
];

export const CALLIGRAPHY_STYLES = [
  {
    id: 'kaisho',
    name: '楷書',
    romaji: 'Kaisho',
    label: 'Standard Block',
    description: 'Decisive, structured strokes with clear stops (止め) and flicks (払い).',
    bristleCount: 9,
    spreadBase: 0.55,
    inkAlpha: 0.94,
    kasuriDryBrush: false,
    speedSensitivity: 0.28
  },
  {
    id: 'gyosho',
    name: '行書',
    romaji: 'Gyōsho',
    label: 'Semi-Cursive',
    description: 'Flowing continuous movement with soft connections and fluid speed transitions.',
    bristleCount: 12,
    spreadBase: 0.72,
    inkAlpha: 0.88,
    kasuriDryBrush: false,
    speedSensitivity: 0.42
  },
  {
    id: 'sosho',
    name: '草書',
    romaji: 'Sōsho',
    label: 'Cursive / Grass',
    description: 'Highly expressive, rapid sweeps with authentic 飛白 (flying white dry-brush) texture.',
    bristleCount: 16,
    spreadBase: 1.05,
    inkAlpha: 0.82,
    kasuriDryBrush: true,
    speedSensitivity: 0.65
  },
  {
    id: 'reisho',
    name: '隷書',
    romaji: 'Reisho',
    label: 'Clerical Script',
    description: 'Ancient Han dynasty dignity with sweeping wave strokes (波磔) and wide square poise.',
    bristleCount: 11,
    spreadBase: 0.65,
    inkAlpha: 0.95,
    kasuriDryBrush: false,
    speedSensitivity: 0.22
  },
  {
    id: 'tensho',
    name: '篆書',
    romaji: 'Tensho',
    label: 'Archaic Seal Script',
    description: 'Solemn ceremonial seal lines with uniform cylindrical width (玉箸) and rounded turns.',
    bristleCount: 10,
    spreadBase: 0.50,
    inkAlpha: 0.96,
    kasuriDryBrush: false,
    speedSensitivity: 0.10
  },
  {
    id: 'bokushou',
    name: '墨象',
    romaji: 'Bokushō',
    label: 'Zen / Avant-Garde',
    description: 'Dynamic avant-garde brushwork with explosive velocity, splashing micro-droplets, and deep saturated pools.',
    bristleCount: 18,
    spreadBase: 1.25,
    inkAlpha: 0.90,
    kasuriDryBrush: true,
    speedSensitivity: 0.75
  }
];

export const BRUSH_TYPES = [
  {
    id: 'futofude',
    name: '太筆',
    romaji: 'Futofude',
    label: 'Bold Bamboo Brush',
    sizeMultiplier: 1.0,
    description: 'Full-bodied traditional brush for robust kanji calligraphy.'
  },
  {
    id: 'mensofude',
    name: '面相筆',
    romaji: 'Mensōfude',
    label: 'Fine Detail Brush',
    sizeMultiplier: 0.65,
    description: 'Slender weasel-hair brush for delicate, hairline precision strokes.'
  },
  {
    id: 'reishofude',
    name: '隷書平筆',
    romaji: 'Reishofude',
    label: 'Flat Chisel Brush',
    sizeMultiplier: 1.25,
    isFlatChisel: true,
    description: 'Flared chisel tip for ancient clerical script (隷書) and dramatic width shifts.'
  },
  {
    id: 'kappitsufude',
    name: '渇筆粗毛',
    romaji: 'Kappitsufude',
    label: 'Dry Split Brush',
    sizeMultiplier: 1.1,
    description: 'Coarse split bristles creating dramatic dry-brush (かすれ) striations and paper fiber texture.'
  },
  {
    id: 'goumoufude',
    name: '剛毛飛沫',
    romaji: 'Gōmōfude',
    label: 'Wild Boar Splatter',
    sizeMultiplier: 1.15,
    description: 'Stiff springy bristles ejecting energetic sumi ink micro-droplets on swift strokes.'
  },
  {
    id: 'kanafude',
    name: '小筆かな',
    romaji: 'Kanafude',
    label: 'Slender Kana Brush',
    sizeMultiplier: 0.55,
    description: 'Ultra-flexible sheep-hair brush tuned for flowing Japanese waka poetry and continuous kana ligatures.'
  }
];
