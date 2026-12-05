// Mobile & Browser Haptic Tactile Feedback Engine
// Provides subtle authentic tactile vibrations for brush strokes, dry-brush sweep, and Hanko seal press

export function triggerStrokeStartHaptic() {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(8); // Subtle crisp tick on brush-to-paper contact (筆入れ)
    }
  } catch (e) {
    // Ignore environments where vibration is disallowed
  }
}

export function triggerKasuriSweepHaptic() {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([4, 18, 4]); // Micro-rumble mimicking brush bristle paper friction (かすれ)
    }
  } catch (e) {
    // Ignore
  }
}

export function triggerHankoStampHaptic() {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(32); // Satisfying heavy stamp thump (押印)
    }
  } catch (e) {
    // Ignore
  }
}

export function triggerEraserToggleHaptic() {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([6, 30, 6]); // Double-click pattern — signals tool change (消しゴム切替)
    }
  } catch (e) {
    // Ignore
  }
}

