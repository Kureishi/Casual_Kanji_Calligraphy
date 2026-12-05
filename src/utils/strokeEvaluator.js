// Stroke Evaluator for real-time Japanese Calligraphy validation
// Validates stroke overlap with Kanji Background Guide and expected stroke trajectory

// Module-level cache for rasterized background kanji mask
let maskCanvas = null;
let maskCtx = null;
let cachedMaskChar = null;
let cachedMaskData = null;
const MASK_SIZE = 200;

/**
 * Calculates what percentage of the user's drawn stroke points overlap
 * with the rendered "Kanji Background Guide" glyph.
 * 
 * @param {Array<{x: number, y: number}>} normPoints Points in 0..100 normalized coordinates
 * @param {string} kanjiChar The target Kanji character
 * @returns {number} Overlap ratio from 0.0 to 1.0
 */
export function calculateGuideOverlap(normPoints, kanjiChar) {
  if (!normPoints || normPoints.length === 0 || !kanjiChar) {
    return 0.0;
  }

  try {
    if (typeof document === 'undefined') return 0.0;

    if (!maskCanvas) {
      maskCanvas = document.createElement('canvas');
      maskCanvas.width = MASK_SIZE;
      maskCanvas.height = MASK_SIZE;
      maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    }

    if (cachedMaskChar !== kanjiChar) {
      maskCtx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
      maskCtx.fillStyle = '#000000';
      maskCtx.font = `900 ${Math.round(MASK_SIZE * 0.72)}px "Noto Serif JP", "Sawarabi Mincho", serif`;
      maskCtx.textAlign = 'center';
      maskCtx.textBaseline = 'middle';
      maskCtx.fillText(kanjiChar, MASK_SIZE / 2, MASK_SIZE / 2 + MASK_SIZE * 0.04);

      cachedMaskData = maskCtx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
      cachedMaskChar = kanjiChar;
    }

    if (!cachedMaskData) return 0.0;

    const samples = resamplePoints(normPoints, 25);
    let hitCount = 0;
    // Search radius: 5px in 200x200 space (2.5% of canvas width) for natural brush tolerance
    const searchRadius = 5;

    for (let i = 0; i < samples.length; i++) {
      const px = Math.round((samples[i].x / 100) * MASK_SIZE);
      const py = Math.round((samples[i].y / 100) * MASK_SIZE);

      let isHit = false;
      for (let dy = -searchRadius; dy <= searchRadius && !isHit; dy++) {
        const ny = py + dy;
        if (ny < 0 || ny >= MASK_SIZE) continue;
        for (let dx = -searchRadius; dx <= searchRadius; dx++) {
          const nx = px + dx;
          if (nx < 0 || nx >= MASK_SIZE) continue;
          if (dx * dx + dy * dy <= searchRadius * searchRadius) {
            const alpha = cachedMaskData[(ny * MASK_SIZE + nx) * 4 + 3];
            if (alpha > 20) {
              isHit = true;
              break;
            }
          }
        }
      }

      if (isHit) {
        hitCount++;
      }
    }

    return hitCount / samples.length;
  } catch (err) {
    console.warn('Guide overlap calculation error:', err);
    return 0.0;
  }
}

export function evaluateStroke(drawnPoints, expectedPoints, currentStrokeIndex, totalStrokes, overlapRatio = null) {
  if (!drawnPoints || drawnPoints.length < 2) {
    return {
      isValid: false,
      score: 0,
      feedback: 'Stroke too short or invalid.',
      overlapRatio: 0
    };
  }

  const hasExpectedStroke = expectedPoints && expectedPoints.length > 0 && expectedPoints[currentStrokeIndex];
  const targetStroke = hasExpectedStroke ? expectedPoints[currentStrokeIndex] : null;

  // 1. Resample drawn points (0..100 normalized)
  const resampledDrawn = resamplePoints(drawnPoints, 20);
  const drawnStart = resampledDrawn[0];
  const drawnEnd = resampledDrawn[resampledDrawn.length - 1];

  let startDist = 0;
  let endDist = 0;
  let avgError = 0;
  let score = 75;

  if (targetStroke && targetStroke.length >= 2) {
    const resampledTarget = resamplePoints(targetStroke, 20);
    const targetStart = resampledTarget[0];
    const targetEnd = resampledTarget[resampledTarget.length - 1];

    // Forward evaluation
    const forwardStartDist = distance(drawnStart, targetStart);
    const forwardEndDist = distance(drawnEnd, targetEnd);
    let forwardTotalError = 0;
    for (let i = 0; i < resampledDrawn.length; i++) {
      forwardTotalError += distance(resampledDrawn[i], resampledTarget[i]);
    }
    const forwardAvgError = forwardTotalError / resampledDrawn.length;

    // Reverse evaluation (stroke drawn in opposite direction - no directional penalty)
    const revStartDist = distance(drawnStart, targetEnd);
    const revEndDist = distance(drawnEnd, targetStart);
    let revTotalError = 0;
    for (let i = 0; i < resampledDrawn.length; i++) {
      revTotalError += distance(resampledDrawn[i], resampledTarget[resampledTarget.length - 1 - i]);
    }
    const revAvgError = revTotalError / resampledDrawn.length;

    // Choose the orientation that best fits the drawn stroke (directional freedom)
    if (revAvgError < forwardAvgError || (revStartDist + revEndDist < forwardStartDist + forwardEndDist)) {
      startDist = revStartDist;
      endDist = revEndDist;
      avgError = revAvgError;
    } else {
      startDist = forwardStartDist;
      endDist = forwardEndDist;
      avgError = forwardAvgError;
    }

    score = Math.max(0, 100 - avgError * 1.3 - startDist * 0.4 - endDist * 0.4);
  }

  // ─── Rule 2: Must touch / overlap the background guide ───
  // If overlapRatio is low (< 0.60), the stroke never touched the background guide!
  if (overlapRatio !== null && overlapRatio < 0.60) {
    return {
      isValid: false,
      score: Math.min(score, 25),
      feedback: `Stroke does not match background guide. Trace along the character!`,
      overlapRatio
    };
  }

  // ─── Rule 3: High overlap (>= 90% / >= 0.88) with background guide ───
  // "As long as the stroke overlaps at least 90% with the Kanji Background Guide, perhaps let the feedback be 'Acceptable stroke'"
  if (overlapRatio !== null && overlapRatio >= 0.88) {
    const finalScore = Math.max(score, Math.round(overlapRatio * 100), 80);
    let feedback = 'Acceptable stroke';
    if (finalScore >= 95 && avgError < 16) {
      feedback = '✨ Perfect stroke!';
    } else if (finalScore >= 88) {
      feedback = 'Acceptable stroke';
    }
    return {
      isValid: true,
      score: finalScore,
      feedback,
      overlapRatio
    };
  }

  // ─── Rule 4: Moderate overlap (0.60 <= overlapRatio < 0.88) ───
  if (hasExpectedStroke) {
    const isValid = score >= 50 && (startDist < 35 || endDist < 35);
    if (!isValid) {
      return {
        isValid: false,
        score: Math.round(score),
        feedback: `Stroke ${currentStrokeIndex + 1} position inaccurate. Try tracing the guide!`,
        overlapRatio: overlapRatio || 0
      };
    }

    let feedback = 'Acceptable stroke';
    if (score >= 85) feedback = '✨ Perfect stroke!';
    else if (score >= 70) feedback = '👍 Well drawn!';

    return {
      isValid: true,
      score: Math.round(score),
      feedback,
      overlapRatio: overlapRatio || 0
    };
  } else {
    // If no vector paths exist, but overlapRatio >= 0.60:
    return {
      isValid: true,
      score: Math.max(75, Math.round((overlapRatio || 0.8) * 100)),
      feedback: 'Acceptable stroke',
      overlapRatio: overlapRatio || 0.8
    };
  }
}

function distance(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function resamplePoints(points, count) {
  if (points.length <= 1) return points;

  let totalLength = 0;
  for (let i = 1; i < points.length; i++) {
    totalLength += distance(points[i - 1], points[i]);
  }

  if (totalLength === 0) return Array(count).fill(points[0]);

  const step = totalLength / (count - 1);
  const result = [points[0]];

  let currentIdx = 0;
  let accumulatedDist = 0;
  let prevPoint = points[0];

  for (let i = 1; i < count - 1; i++) {
    const targetDist = i * step;

    while (currentIdx < points.length - 1) {
      const nextPoint = points[currentIdx + 1];
      const segmentDist = distance(prevPoint, nextPoint);

      if (accumulatedDist + segmentDist >= targetDist) {
        const remaining = targetDist - accumulatedDist;
        const ratio = segmentDist > 0 ? remaining / segmentDist : 0;
        const interp = {
          x: prevPoint.x + ratio * (nextPoint.x - prevPoint.x),
          y: prevPoint.y + ratio * (nextPoint.y - prevPoint.y)
        };
        result.push(interp);
        break;
      } else {
        accumulatedDist += segmentDist;
        prevPoint = nextPoint;
        currentIdx++;
      }
    }
  }

  result.push(points[points.length - 1]);
  return result;
}
