// Calligraphy Brushstroke Physics & Classical Technique Recognition Engine
// Implements the Eight Principles of Yong (永字八法 Eiji Happō), Corner Turns (折 Ore / 頓挫 Tonzā),
// Three-Stage Stroke Mechanics (起筆 Kihitsu, 送筆 Sōhitsu, 終筆 Shūhitsu), and Air Trails (気脈 Kimyaku).

/**
 * Evaluates the geometric, velocity, and pressure profile of a finished stroke
 * and classifies it into one of the classical East Asian calligraphy stroke types.
 *
 * @param {Array<{x: number, y: number, pressure: number, velocity: number, time: number}>} points
 * @param {boolean} hadCornerTurn Whether an Ore (頓挫) sharp corner turn was registered during drawing
 * @param {string} styleId 'kaisho' | 'gyosho' | 'sosho' | 'reisho' | 'tensho' | 'bokushou'
 * @returns {{ id: string, kanji: string, name: string, principle: string, quality: string, detail: string }}
 */
export function classifyCalligraphyStroke(points, hadCornerTurn = false, styleId = 'kaisho') {
  if (!points || points.length < 2) {
    return null;
  }

  const pStart = points[0];
  const pEnd = points[points.length - 1];
  const dx = pEnd.x - pStart.x;
  const dy = pEnd.y - pStart.y;
  const netDist = Math.hypot(dx, dy);

  // Total trajectory arc length
  let arcLength = 0;
  let maxVel = 0;
  let avgVel = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    arcLength += d;
    const v = points[i].velocity || 0;
    if (v > maxVel) maxVel = v;
    avgVel += v;
  }
  avgVel = avgVel / Math.max(1, points.length - 1);

  const endVelocity = points[points.length - 1].velocity || 0;
  const endPressure = points[points.length - 1].pressure || 0.5;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI; // -180 to 180

  // 1. 側 (Soku) — 点 (Teardrop Dot)
  // Short stroke with low total displacement, rounded pressure profile
  if (arcLength < 55 && netDist < 50) {
    const quality = endPressure > 0.4 ? '飽満' : '鋭利';
    return {
      id: 'ten',
      principle: '側 (Soku)',
      kanji: '点',
      name: 'Dot (側・点)',
      quality,
      detail: quality === '飽満' ? 'Heavy, nourished droplet (飽満)' : 'Crisp, piercing droplet (鋭利)'
    };
  }

  // 2. 折 (Ore) — 折れ (Sharp Angular Corner with Tonzā 頓挫)
  if (hadCornerTurn) {
    const quality = avgVel > 0.5 ? '剛健' : '沈着';
    return {
      id: 'ore',
      principle: '折 (Ore)',
      kanji: '折れ',
      name: 'Corner (折・角)',
      quality,
      detail: quality === '剛健' ? 'Sharp, resolute shoulder (剛健)' : 'Steadfast, anchored corner (沈着)'
    };
  }

  // 3. 趯 (Teki) — 跳ね (Hook Flick)
  // End of stroke turns sharply upward or leftward at high velocity
  if (points.length >= 4) {
    const pPrev = points[Math.max(0, points.length - 3)];
    const exitDx = pEnd.x - pPrev.x;
    const exitDy = pEnd.y - pPrev.y;
    const exitAngle = (Math.atan2(exitDy, exitDx) * 180) / Math.PI;
    const deltaAngle = Math.abs(exitAngle - angleDeg);

    if (deltaAngle > 50 && (endVelocity > 0.45 || maxVel > 0.8)) {
      return {
        id: 'hane',
        principle: '趯 (Teki)',
        kanji: '跳ね',
        name: 'Hook (趯・跳ね)',
        quality: '勁抜',
        detail: 'Snapping hook with spring-like vitality (勁抜)'
      };
    }
  }

  // 4. 磔 (Taku) — 右はらい (Right Falling Sweep with Swell / 波磔 Hatakuseki)
  // Angle roughly between +15° and +75° (downward right)
  if (angleDeg >= 15 && angleDeg <= 75 && dx > 35 && dy > 30) {
    const isFeathered = endPressure < 0.25 || endVelocity > 0.55;
    const quality = isFeathered ? '波磔美' : '雄渾';
    return {
      id: 'migiharai',
      principle: '磔 (Taku)',
      kanji: '右払い',
      name: 'Right Sweep (磔・右払い)',
      quality,
      detail: isFeathered ? 'Flowing wave and swallow-tail release (波磔美)' : 'Deep, weighted rightward anchor (雄渾)'
    };
  }

  // 5. 掠 (Ryo) — 左はらい (Long Left Sweep)
  // Angle roughly between +105° and +170° (downward left)
  if (angleDeg >= 105 && angleDeg <= 170 && dx < -30 && dy > 30) {
    const isCleanFlick = endVelocity > 0.5 || endPressure < 0.2;
    const quality = isCleanFlick ? '流暢' : '深遠';
    return {
      id: 'hidariharai',
      principle: '掠 (Ryo)',
      kanji: '左払い',
      name: 'Left Sweep (掠・左払い)',
      quality,
      detail: isCleanFlick ? 'Graceful, tapering comb sweep (流暢)' : 'Deep, resolute left descent (深遠)'
    };
  }

  // 6. 策 (Saku) — すくい (Upward Slant Whip)
  // Angle roughly between -65° and -10° (upward right flick)
  if (angleDeg >= -65 && angleDeg <= -10 && dx > 25 && dy < -15) {
    return {
      id: 'saku',
      principle: '策 (Saku)',
      kanji: 'すくい',
      name: 'Upward Whip (策・すくい)',
      quality: '飛揚',
      detail: 'Ascending whip with horse-riding urgency (飛揚)'
    };
  }

  // 7. 啄 (Taku) — 短い左払い (Quick Short Left Peck)
  // Short rapid downward-left stroke
  if (angleDeg >= 115 && angleDeg <= 165 && arcLength < 110 && maxVel > 0.6) {
    return {
      id: 'taku_short',
      principle: '啄 (Taku)',
      kanji: '短払い',
      name: 'Short Peck (啄・短払い)',
      quality: '敏捷',
      detail: 'Swift bird-peck darting leftward (敏捷)'
    };
  }

  // 8. 勒 (Roku) — 横画 (Horizontal Line with weighted Tome)
  if (Math.abs(dx) > Math.abs(dy) * 2 && dx > 35) {
    const isSolidTome = endPressure > 0.35 || endVelocity < 0.4;
    const quality = isSolidTome ? '中鋒健' : '軽妙';
    return {
      id: 'yoko',
      principle: '勒 (Roku)',
      kanji: '横画',
      name: 'Horizontal (勒・横画)',
      quality,
      detail: isSolidTome ? 'Level bridge with firm centered-tip bone (中鋒健)' : 'Light, swift horizontal stroke (軽妙)'
    };
  }

  // 9. 努 (Nu) — 縦画 (Vertical Pillar Line)
  if (Math.abs(dy) > Math.abs(dx) * 2 && dy > 35) {
    const isHangingNeedle = endPressure < 0.2 || endVelocity > 0.6;
    const quality = isHangingNeedle ? '懸針' : '垂露';
    return {
      id: 'tate',
      principle: '努 (Nu)',
      kanji: '縦画',
      name: 'Vertical (努・縦画)',
      quality,
      detail: isHangingNeedle ? 'Sharp hanging-needle terminus (懸針)' : 'Suspended dewdrop weighted stop (垂露)'
    };
  }

  // 10. General 止め (Tome / Solid Anchor Stop)
  return {
    id: 'tome',
    principle: '終筆 (Shūhitsu)',
    kanji: '止め',
    name: 'Firm Stop (終筆・止め)',
    quality: '端正',
    detail: 'Balanced stop with anchored ink deposit (端正)'
  };
}

/**
 * Draws a classical cursive "Air Trail" (気脈 Kimyaku / 連綿 Renmen).
 * Connects the lift point of the previous stroke to the touch-down point of the
 * next stroke with an authentic, ethereal ink-breath hairline.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x0 Previous stroke lift X
 * @param {number} y0 Previous stroke lift Y
 * @param {number} x1 Next stroke entry X
 * @param {number} y1 Next stroke entry Y
 * @param {[number, number, number]} rgb Base ink color RGB
 */
export function drawKimyakuTrail(ctx, x0, y0, x1, y1, rgb = [22, 20, 18]) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  if (dist < 20 || dist > 420) return;

  const [r, g, b] = rgb;
  const midX = (x0 + x1) / 2;
  const midY = (y0 + y1) / 2;

  // Subtle natural lateral curve reflecting the hand's natural wrist arc
  const perpX = -(y1 - y0) / dist;
  const perpY = (x1 - x0) / dist;
  const arcAmount = Math.min(24, dist * 0.12) * (Math.random() > 0.5 ? 1 : -1);

  const ctrlX = midX + perpX * arcAmount;
  const ctrlY = midY + perpY * arcAmount;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x1, y1);

  // Ethereal diluted sumi wash: ~10% to 15% opacity with organic hair thickness
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.13)`;
  ctx.lineWidth = Math.max(0.7, Math.min(1.4, 28 / dist));
  ctx.lineCap = 'round';
  ctx.stroke();

  // Fine core fibre inside the trail
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.07)`;
  ctx.lineWidth = 0.5;
  ctx.stroke();

  ctx.restore();
}

