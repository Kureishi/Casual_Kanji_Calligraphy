// Daily Kanji Ritual & Streak Tracking Service

const STORAGE_KEY = 'kanji_daily_streak_data';

// Curated pool of 365 culturally rich kanji with seasonal themes
const SEASONAL_CURATED = [
  // Winter / New Year
  { k: '光', note: 'First Light of Dawn (初日の出) — Radiant Hope' },
  { k: '新', note: 'Renewal & Beginning — Fresh Resolve' },
  { k: '寿', note: 'Longevity & Celebration — Auspicious Blessing' },
  { k: '雪', note: 'Pure Winter Snow — Silent Serenity' },
  { k: '寒', note: 'Winter Chill — Endurance and Inner Fortitude' },
  { k: '松', note: 'Evergreen Pine — Steadfast Resilience' },
  { k: '竹', note: 'Bamboo — Flexibility in the Winter Wind' },
  { k: '梅', note: 'Plum Blossom — Blooming First in the Cold' },
  { k: '春', note: 'Spring Rebirth — The Arrival of Warmth' },
  { k: '桜', note: 'Cherry Blossom — The Sublime Ephemeral Beauty' },
  { k: '花', note: 'Blossom — Nature Flowering in Splendor' },
  { k: '風', note: 'Spring Breeze — Free, Unbound Spirit' },
  { k: '悠', note: 'Boundless Tranquility — Calm Leisure' },
  { k: '雅', note: 'Refined Elegance — Classical Grace' },
  { k: '道', note: 'The Way — Lifelong Dedication and Craft' },
  { k: '心', note: 'Heart, Mind, and Spirit — The Core of Shodo' },
  { k: '和', note: 'Harmony and Peace — Japanese Cultural Essence' },
  { k: '誠', note: 'Sincerity & Truth — Pure Intention' },
  { k: '龍', note: 'Dragon — Soaring Celestial Energy' },
  { k: '虎', note: 'Tiger — Fierce Dignity and Bravery' },
  { k: '夢', note: 'Dreams and Aspiration — Infinite Possibility' },
  { k: '空', note: 'Sky, Space, and Void — Boundless Emptiness' },
  { k: '海', note: 'Ocean — Vast Depth and Unyielding Tide' },
  { k: '月', note: 'Moon — Serene Autumn Illumination' },
  { k: '星', note: 'Star — Guiding Constellation in the Dark' },
  { k: '静', note: 'Stillness — Meditative Peace of the Inkstone' },
  { k: '響', note: 'Resonance — The Echo of a True Stroke' },
  { k: '禅', note: 'Zen — Uncluttered Presence in Each Moment' },
  { k: '絆', note: 'Bonds of Affection — Enduring Human Connection' },
  { k: '命', note: 'Life & Vitality — Precious Fleeting Spark' },
  { k: '舞', note: 'Dance — The Kinetic Rhythm of the Brush' },
  { k: '創', note: 'Creation — Giving Form to the Unseen' }
];

export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Compute deterministic index for today
export function getDailyKanji(allKanjiList) {
  const todayStr = getTodayDateString();
  let hash = 0;
  for (let i = 0; i < todayStr.length; i++) {
    hash = (hash * 31 + todayStr.charCodeAt(i)) & 0xffffffff;
  }
  const absHash = Math.abs(hash);

  const curatedItem = SEASONAL_CURATED[absHash % SEASONAL_CURATED.length];
  const foundInAll = allKanjiList.find((k) => k.kanji === curatedItem.k);

  const fallback = allKanjiList[absHash % (allKanjiList.length || 1)];
  const selected = foundInAll || fallback || {
    kanji: curatedItem.k,
    meaning: 'Harmony',
    jlpt: 'N5',
    strokes: 8,
    onyomi: 'ワ',
    kunyomi: 'やわ・らぐ'
  };

  return {
    ...selected,
    dailyNote: curatedItem.note,
    dateString: todayStr
  };
}

export function getStreakInfo() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const today = getTodayDateString();

    const lastCompleted = data.lastCompletedDate || null;
    let currentStreak = data.currentStreak || 0;
    const maxStreak = data.maxStreak || 0;
    const isCompletedToday = lastCompleted === today;

    // Check if streak is broken (more than 1 day difference from last completion)
    if (lastCompleted && !isCompletedToday) {
      const lastDate = new Date(lastCompleted);
      const todayDate = new Date(today);
      const diffDays = Math.round((todayDate - lastDate) / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        currentStreak = 0; // streak lapsed
      }
    }

    return {
      currentStreak,
      maxStreak,
      isCompletedToday,
      lastCompletedDate: lastCompleted,
      history: data.history || []
    };
  } catch (e) {
    return {
      currentStreak: 0,
      maxStreak: 0,
      isCompletedToday: false,
      lastCompletedDate: null,
      history: []
    };
  }
}

export function markDailyCompleted(kanjiChar) {
  try {
    const prev = getStreakInfo();
    const today = getTodayDateString();

    if (prev.lastCompletedDate === today) {
      return prev; // already recorded today
    }

    let nextStreak = prev.currentStreak + 1;
    let nextMax = Math.max(prev.maxStreak, nextStreak);

    const newHistory = [
      { date: today, kanji: kanjiChar },
      ...(prev.history || []).filter((h) => h.date !== today)
    ].slice(0, 60); // keep last 60 entries

    const payload = {
      lastCompletedDate: today,
      currentStreak: nextStreak,
      maxStreak: nextMax,
      history: newHistory
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

    return {
      currentStreak: nextStreak,
      maxStreak: nextMax,
      isCompletedToday: true,
      lastCompletedDate: today,
      history: newHistory
    };
  } catch (e) {
    console.warn('Daily streak save error:', e);
    return getStreakInfo();
  }
}
