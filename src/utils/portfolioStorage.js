// Portfolio & Artwork Archive Storage Manager

const GALLERY_KEY = 'kanji_calligraphy_gallery';
const MAX_SAVED_ITEMS = 50; // Protect localStorage quota

export function getSavedArtworks() {
  try {
    const raw = localStorage.getItem(GALLERY_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to load gallery artworks:', e);
    return [];
  }
}

export function saveArtworkToGallery({
  imageData,
  kanji,
  meaning,
  reading,
  styleId = 'kaisho',
  styleName = '楷書',
  brushTypeId = 'futofude',
  brushTypeName = '太筆',
  theme = 'washi',
  paperFormat = 'shikishi',
  jlpt = 'N5',
  hankoName = '雅号'
}) {
  try {
    const currentList = getSavedArtworks();
    const newItem = {
      id: `art_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: Date.now(),
      dateFormatted: new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium' }).format(new Date()),
      kanji: kanji || '字',
      meaning: meaning || 'Calligraphy Piece',
      reading: reading || '書道',
      styleId,
      styleName,
      brushTypeId,
      brushTypeName,
      theme,
      paperFormat,
      jlpt,
      imageData,
      hankoName
    };

    // Prepend new work, cap total count
    const updated = [newItem, ...currentList].slice(0, MAX_SAVED_ITEMS);
    localStorage.setItem(GALLERY_KEY, JSON.stringify(updated));
    return { success: true, item: newItem };
  } catch (e) {
    console.warn('Save to gallery failed (possibly quota exceeded):', e);
    return { success: false, error: e.message };
  }
}

export function deleteArtworkFromGallery(id) {
  try {
    const currentList = getSavedArtworks();
    const updated = currentList.filter((item) => item.id !== id);
    localStorage.setItem(GALLERY_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.warn('Delete artwork failed:', e);
    return getSavedArtworks();
  }
}
