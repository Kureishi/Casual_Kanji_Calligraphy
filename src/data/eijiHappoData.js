// Classical Eight Principles of Yong (永字八法 Eiji Happō) Database
// The foundational curriculum of Chinese and Japanese calligraphy.
// Legend attributes this system to Lady Wei (衛夫人) and Wang Xizhi (王羲之).

export const EIJI_HAPPO_PRINCIPLES = [
  {
    id: 'soku',
    number: 1,
    principle: '側',
    reading: 'ソク (Soku)',
    name: '点 (Dot)',
    title: '側 — 筆を傾けて点を打つ',
    summary: 'The Teardrop Dot',
    metaphor: '如鳥之翻翼，如高峰墜石 (Like a rock plummeting from a mountain peak, landing with deep weight)',
    phases: {
      kihitsu: 'Enter at 45° angle (露鋒 Rohō), lightly touching the paper tip-first.',
      sohitsu: 'Press the belly (腹) of the brush down and slightly rightward to expand the ink belly.',
      shuhitsu: 'Pause, collect the tip inward without dragging, and lift cleanly straight up.'
    },
    stylusTip: 'Start light, press down firmly in the center to bloom the dot, then lift cleanly without trailing.',
    idealTechnique: 'ten',
    targetKanji: {
      id: 'eiji_soku',
      kanji: '丶',
      meaning: 'Principle 1: 側 (Soku) — The Teardrop Dot',
      onyomi: 'ソク',
      kunyomi: 'てん',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'roku',
    number: 2,
    principle: '勒',
    reading: 'ロク (Roku)',
    name: '横画 (Horizontal Bridge)',
    title: '勒 — 馬の手綱を引き締めるように横に引く',
    summary: 'The Horizontal Bridge',
    metaphor: '如勒馬之銜 (Like pulling tight on a galloping horse’s reins; steady tension)',
    phases: {
      kihitsu: 'Enter in reverse (蔵鋒 Zōhō) or sharp 45° slant, tucking the tip into the head.',
      sohitsu: 'Keep the brush tip centered (中鋒 Chūhō); pull across slightly ascending (+3° to +5°).',
      shuhitsu: 'Press down slightly at the end (頓 Tonton), pivot inward, and lift for a weighted Tome (止め).'
    },
    stylusTip: 'Do not draw a flat stick. Ascend slightly toward the right, press firmly at the end, and stop cleanly.',
    idealTechnique: 'yoko',
    targetKanji: {
      id: 'eiji_roku',
      kanji: '一',
      meaning: 'Principle 2: 勒 (Roku) — The Horizontal Bridge',
      onyomi: 'ロク',
      kunyomi: 'よこ',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'nu',
    number: 3,
    principle: '努',
    reading: 'ド (Nu)',
    name: '縦画 (Vertical Pillar)',
    title: '努 — 力を込めてまっすぐ引く',
    summary: 'The Vertical Pillar',
    metaphor: '如萬歲枯藤 (Like a ten-thousand-year-old vine; iron strength with slight elastic curve)',
    phases: {
      kihitsu: 'Enter firmly at a 45° angle, establishing a solid shoulder.',
      sohitsu: 'Pull downward with centered-tip tension. Never bowed inward; maintain a proud, rigid spine.',
      shuhitsu: 'Either end with a heavy suspended dewdrop (垂露) or sharpen into a hanging needle (懸針).'
    },
    stylusTip: 'Maintain firm, constant pressure all the way down. Keep your wrist steady.',
    idealTechnique: 'tate',
    targetKanji: {
      id: 'eiji_nu',
      kanji: '丨',
      meaning: 'Principle 3: 努 (Nu) — The Vertical Pillar',
      onyomi: 'ド',
      kunyomi: 'たて',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'teki',
    number: 4,
    principle: '趯',
    reading: 'テキ (Teki)',
    name: '跳ね (Hook)',
    title: '趯 — 足で蹴り上げるように跳ねる',
    summary: 'The Snapping Hook',
    metaphor: '如人之躍 (Like a warrior crouching low and springing high into the air)',
    phases: {
      kihitsu: 'Descend vertically down the spine.',
      sohitsu: 'At the bottom, pause and press down firmly (頓 Tonton), redirecting the brush tip leftward.',
      shuhitsu: 'Snap upward and to the left with sharp, whipping acceleration, releasing ink into a sharp beak.'
    },
    stylusTip: 'Pause at the bottom before flicking. The hook comes from the redirection, not just speed.',
    idealTechnique: 'hane',
    targetKanji: {
      id: 'eiji_teki',
      kanji: '亅',
      meaning: 'Principle 4: 趯 (Teki) — The Snapping Hook',
      onyomi: 'テキ',
      kunyomi: 'はね',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'saku',
    number: 5,
    principle: '策',
    reading: 'サク (Saku)',
    name: 'すくい (Upward Slant Whip)',
    title: '策 — 馬に鞭をあてるように右上へ払う',
    summary: 'The Ascending Whip',
    metaphor: '如策馬之鞭 (Like whipping a steed onward; swift, diagonal urgency upward)',
    phases: {
      kihitsu: 'Anchor tip firmly at bottom-left.',
      sohitsu: 'Whip diagonally upward and to the right (+30° to +45°).',
      shuhitsu: 'Accelerate and lift gradually off the paper to a crisp point.'
    },
    stylusTip: 'Start with deliberate weight on the bottom left, then accelerate swiftly upward to the right.',
    idealTechnique: 'saku',
    targetKanji: {
      id: 'eiji_saku',
      kanji: '冫',
      meaning: 'Principle 5: 策 (Saku) — The Ascending Whip',
      onyomi: 'サク',
      kunyomi: 'すくい',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'ryo',
    number: 6,
    principle: '掠',
    reading: 'リョウ (Ryo)',
    name: '左はらい (Long Left Sweep)',
    title: '掠 — 髪をすくように左下へ払う',
    summary: 'The Long Left Sweep',
    metaphor: '如篦之掠髮 (Like a fine wooden comb gliding gently through long hair)',
    phases: {
      kihitsu: 'Enter at 45° angle, thick and grounded.',
      sohitsu: 'Glide smoothly downward and curving out toward the lower-left.',
      shuhitsu: 'Do not flick hurriedly; ease the tip off the washi over the final third to a feathered needle.'
    },
    stylusTip: 'Start heavy, then let pressure naturally decay into a long, graceful curve.',
    idealTechnique: 'hidariharai',
    targetKanji: {
      id: 'eiji_ryo',
      kanji: '丿',
      meaning: 'Principle 6: 掠 (Ryo) — The Long Left Sweep',
      onyomi: 'リョウ',
      kunyomi: 'ひだりはらい',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'taku_short',
    number: 7,
    principle: '啄',
    reading: 'タク (Taku)',
    name: '短いはらい (Short Peck)',
    title: '啄 — 鳥が餌をついばむように素早く払う',
    summary: 'The Swift Peck',
    metaphor: '如鳥之啄物 (Like a bird darting down to peck up a single grain of rice)',
    phases: {
      kihitsu: 'Sharp, light contact.',
      sohitsu: 'Rapid downward-left stroke at a steep angle.',
      shuhitsu: 'Swiftly snap the brush up off the page while maintaining crisp control.'
    },
    stylusTip: 'Fast and direct. A sharp, compact flick to the left with zero hesitation.',
    idealTechnique: 'taku_short',
    targetKanji: {
      id: 'eiji_taku_short',
      kanji: 'ノ',
      meaning: 'Principle 7: 啄 (Taku) — The Swift Peck',
      onyomi: 'タク',
      kunyomi: 'みじかいはらい',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'taku_long',
    number: 8,
    principle: '磔',
    reading: 'タク (Taku)',
    name: '右はらい (Right Wave & Swell)',
    title: '磔 — 裂くように力を込めて右下へ払い抜く',
    summary: 'The Right Wave & Swell (波磔 Hatakuseki)',
    metaphor: '如波磔之勢 (Like an ocean wave cresting, crashing, and gliding flat onto the shore)',
    phases: {
      kihitsu: 'Begin light at the upper-left root.',
      sohitsu: 'Descend to the lower-right, gradually increasing pressure until reaching maximum belly depth in the lower third.',
      shuhitsu: 'Flatten the stroke angle horizontally, gently lifting the brush out to a razor-sharp swallow tail (燕尾).'
    },
    stylusTip: 'Start light, press deepest near the bottom, flatten horizontal, and release to a sharp needle.',
    idealTechnique: 'migiharai',
    targetKanji: {
      id: 'eiji_taku_long',
      kanji: '乀',
      meaning: 'Principle 8: 磔 (Taku) — The Right Wave & Swell',
      onyomi: 'タク',
      kunyomi: 'みぎはらい',
      strokes: 1,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  },
  {
    id: 'ei_full',
    number: 9,
    principle: '永',
    reading: 'エイ (Ei)',
    name: '永 (Eternity — Full Synthesis)',
    title: '永 — 永字八法・八つの技法を一つの文字に結集',
    summary: 'Full Eight Principles Synthesis',
    metaphor: '八法を結集し、永遠の美を宿す (All eight fundamental brush movements united in a single sacred glyph)',
    phases: {
      kihitsu: '1. 点 (側) at top.',
      sohitsu: '2. 横画 (勒) + 3. 縦画 (努) + 4. 跳ね (趯).',
      shuhitsu: '5. すくい (策) + 6. 短払い (啄) + 7. 左払い (掠) + 8. 右払い (磔).'
    },
    stylusTip: 'Bring together all eight brush techniques in harmony, balancing white space (間 Ma) and black ink.',
    idealTechnique: 'all',
    targetKanji: {
      id: 'eiji_master',
      kanji: '永',
      meaning: 'Eternity — The Universal Calligraphy Master Key',
      onyomi: 'エイ',
      kunyomi: 'なが.い',
      strokes: 5,
      jlpt: '八法',
      strokePaths: [],
      strokePoints: []
    }
  }
];

