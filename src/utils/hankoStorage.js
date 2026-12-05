// Hanko (判子 / 落款印) Vermilion Seal Storage & Persistence Manager
// Supports customized shapes (Square, Circle, Gourd), carving styles (Hakubun vs Shubun), and vintage stone weathering

export const HANKO_STORAGE_KEY = 'kanji_calligraphy_last_hanko';
export const ALT_HANKO_STORAGE_KEY = 'shodo_last_hanko_name';
export const HANKO_CONFIG_STORAGE_KEY = 'shodo_hanko_config_v2';
export const DEFAULT_HANKO_NAME = '雅号';

export const DEFAULT_HANKO_CONFIG = {
  name: '雅号',
  shape: 'square', // 'square' (角印) | 'circle' (丸印) | 'gourd' (瓢箪印)
  style: 'hakubun', // 'hakubun' (白文 - intaglio, white characters on vermilion solid block) | 'shubun' (朱文 - relief, vermilion text & outline on paper)
  weathering: 'vintage' // 'vintage' (weathered stone with organic notches) | 'clean' (crisp sharp edge)
};

/**
 * Retrieves the full Hanko seal configuration.
 */
export function getStoredHankoConfig() {
  try {
    const saved = localStorage.getItem(HANKO_CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_HANKO_CONFIG,
        ...parsed,
        name: parsed.name || getStoredHankoName() || DEFAULT_HANKO_NAME
      };
    }
  } catch (e) {
    console.warn('Failed to parse Hanko config from storage:', e);
  }
  return {
    ...DEFAULT_HANKO_CONFIG,
    name: getStoredHankoName() || DEFAULT_HANKO_NAME
  };
}

/**
 * Persists the Hanko seal configuration and broadcasts updates.
 */
export function setStoredHankoConfig(newConfig) {
  try {
    const current = getStoredHankoConfig();
    const merged = {
      ...current,
      ...newConfig,
      name: (newConfig.name != null ? String(newConfig.name) : current.name).trim().slice(0, 4) || DEFAULT_HANKO_NAME
    };

    localStorage.setItem(HANKO_CONFIG_STORAGE_KEY, JSON.stringify(merged));
    // Keep name in sync with legacy keys
    setStoredHankoName(merged.name);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('shodo_hanko_config_changed', {
          detail: merged
        })
      );
    }
    return merged;
  } catch (e) {
    console.warn('Failed to save Hanko config to storage:', e);
    return newConfig;
  }
}

/**
 * Subscribes to Hanko configuration changes.
 */
export function subscribeHankoConfig(callback) {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e) => {
    if (e.detail !== undefined) {
      callback(e.detail);
    }
  };

  const handleStorageEvent = (e) => {
    if (e.key === HANKO_CONFIG_STORAGE_KEY) {
      callback(getStoredHankoConfig());
    }
  };

  window.addEventListener('shodo_hanko_config_changed', handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener('shodo_hanko_config_changed', handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}

/**
 * Retrieves the last remembered Hanko stamp name from persistent storage.
 * Falls back to '雅号' (default artistic pseudonym) if unset.
 */
export function getStoredHankoName() {
  try {
    const saved = localStorage.getItem(HANKO_STORAGE_KEY);
    if (saved !== null && saved !== undefined && saved.trim().length > 0) {
      return saved.trim();
    }
    const alt = localStorage.getItem(ALT_HANKO_STORAGE_KEY);
    if (alt !== null && alt !== undefined && alt.trim().length > 0) {
      return alt.trim();
    }
  } catch (e) {
    console.warn('Failed to read Hanko stamp name from storage:', e);
  }
  return DEFAULT_HANKO_NAME;
}

/**
 * Persists the given Hanko stamp name to storage and notifies all active components.
 * @param {string} name
 */
export function setStoredHankoName(name) {
  try {
    const cleanName = (name != null ? String(name) : '').trim().slice(0, 4);
    const valueToSave = cleanName.length > 0 ? cleanName : DEFAULT_HANKO_NAME;
    localStorage.setItem(HANKO_STORAGE_KEY, valueToSave);
    localStorage.setItem(ALT_HANKO_STORAGE_KEY, valueToSave);

    // Notify other components and tabs
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('shodo_hanko_changed', {
          detail: valueToSave
        })
      );
    }
    return valueToSave;
  } catch (e) {
    console.warn('Failed to save Hanko stamp name to storage:', e);
    return name;
  }
}

/**
 * Subscribes to real-time changes to the Hanko stamp name across components and tabs.
 * @param {Function} callback
 * @returns {Function} cleanup unsubscribe
 */
export function subscribeHankoName(callback) {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e) => {
    if (e.detail !== undefined) {
      callback(e.detail);
    }
  };

  const handleStorageEvent = (e) => {
    if (e.key === HANKO_STORAGE_KEY || e.key === ALT_HANKO_STORAGE_KEY) {
      callback(e.newValue || DEFAULT_HANKO_NAME);
    }
  };

  window.addEventListener('shodo_hanko_changed', handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener('shodo_hanko_changed', handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}
