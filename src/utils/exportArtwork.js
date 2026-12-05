// High-Fidelity Calligraphy Export Engine with Washi Texture & Traditional Presentation Mounts
import { jsPDF } from 'jspdf';

export function getTraditionalJapaneseDate(customDate = new Date()) {
  const classicalMonths = [
    '睦月', '如月', '弥生', '卯月', '皐月', '水無月',
    '文月', '葉月', '長月', '神無月', '霜月', '師走'
  ];
  const kanjiNumerals = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const year = customDate.getFullYear();
  const reiwaYear = year - 2018;
  const eraString = reiwaYear === 1 ? '令和元年' : `令和${kanjiNumerals[reiwaYear] || reiwaYear}年`;
  const monthName = classicalMonths[customDate.getMonth()] || `${customDate.getMonth() + 1}月`;
  return `${eraString} ${monthName} 吉日`;
}

// ─── Resolution multipliers (pixels-per-unit at base canvas size) ────────
// 'standard' → 1× (screen resolution, fast)
// 'hd'       → 2× (~150 DPI equivalent for A4)
// 'print4k'  → 3.5× (~300 DPI print quality, A3)
const RESOLUTION_SCALE = { standard: 1, hd: 2, print4k: 3.5 };

export async function exportCalligraphyArtwork({
  mainCanvas,
  stamps = [],
  kanjiInfo = null,
  theme = 'washi',
  presentation = 'shikishi', // 'shikishi' | 'kakejiku' | 'clean' | 'tokonoma' | 'framed'
  styleName = '楷書',
  stampName = '雅号',
  includeDate = true,
  dateInscription = '',
  action = 'download', // 'download' | 'share' | 'dataUrl'
  format = 'png',      // 'png' | 'jpg' | 'pdf'
  resolution = 'hd',   // 'standard' | 'hd' | 'print4k'
}) {
  if (!mainCanvas) return null;

  const srcW = mainCanvas.width;
  const srcH = mainCanvas.height;
  const scale = RESOLUTION_SCALE[resolution] ?? 2;

  // Base canvas size depending on presentation (at 1×), then scale up
  let baseW, baseH;
  if (presentation === 'kakejiku') {
    baseW = 900;  baseH = 1500;
  } else if (presentation === 'tokonoma') {
    baseW = 1200; baseH = 1500;
  } else if (presentation === 'framed') {
    baseW = 1200; baseH = 900;
  } else if (presentation === 'shikishi') {
    baseW = 1000; baseH = 1100;
  } else {
    // 'clean' — match source canvas at given scale
    baseW = srcW; baseH = srcH;
  }

  const outW = Math.round(baseW * scale);
  const outH = Math.round(baseH * scale);

  const outCanvas = document.createElement('canvas');
  outCanvas.width  = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');

  // Scale context so all render functions draw at higher resolution without changes
  ctx.scale(scale, scale);

  const effectiveDate = dateInscription || (includeDate ? getTraditionalJapaneseDate() : '');

  if (presentation === 'kakejiku') {
    renderKakejikuScroll(ctx, baseW, baseH, mainCanvas, stamps, kanjiInfo, styleName, stampName, effectiveDate);
  } else if (presentation === 'tokonoma') {
    renderTokonomaView(ctx, baseW, baseH, mainCanvas, stamps, kanjiInfo, styleName, stampName, effectiveDate);
  } else if (presentation === 'framed') {
    renderFramedPlaque(ctx, baseW, baseH, mainCanvas, stamps, kanjiInfo, theme, styleName, stampName, effectiveDate);
  } else if (presentation === 'shikishi') {
    renderShikishiBoard(ctx, baseW, baseH, mainCanvas, stamps, kanjiInfo, theme, styleName, stampName, effectiveDate);
  } else {
    renderCleanArtwork(ctx, baseW, baseH, mainCanvas, stamps, theme, stampName, effectiveDate);
  }

  // Reset transform before encoding
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // ─── Action: DataURL ────────────────────────────────────────────────────
  if (action === 'dataUrl') {
    return outCanvas.toDataURL('image/png', 0.95);
  }

  const kanjiSlug = kanjiInfo?.kanji || 'calligraphy';
  const resLabel  = resolution === 'print4k' ? '300dpi' : resolution === 'hd' ? 'hd' : 'std';
  const baseFilename = `shodo_${kanjiSlug}_${presentation}_${resLabel}`;

  // ─── PDF export via jsPDF ───────────────────────────────────────────────
  if (format === 'pdf') {
    const imgData = outCanvas.toDataURL('image/jpeg', 0.92);
    // Choose orientation based on canvas proportions
    const orientation = outW >= outH ? 'landscape' : 'portrait';
    // A4 in mm: 210×297. Use A3 for print4k.
    const pageSize = resolution === 'print4k' ? 'a3' : 'a4';
    const pdf = new jsPDF({ orientation, unit: 'mm', format: pageSize });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    // Fit image to page with equal margins
    const margin = 8;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2;
    const imgAspect = outW / outH;
    let imgW, imgH;
    if (imgAspect >= availW / availH) {
      imgW = availW; imgH = imgW / imgAspect;
    } else {
      imgH = availH; imgW = imgH * imgAspect;
    }
    const imgX = margin + (availW - imgW) / 2;
    const imgY = margin + (availH - imgH) / 2;
    pdf.addImage(imgData, 'JPEG', imgX, imgY, imgW, imgH);
    pdf.save(`${baseFilename}.pdf`);
    return { success: true, method: 'download', format: 'pdf' };
  }

  // ─── Native Share (PNG/JPG) ─────────────────────────────────────────────
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const jpgQuality = format === 'jpg' ? 0.93 : 0.95;
  const ext = format === 'jpg' ? 'jpg' : 'png';
  const filename = `${baseFilename}.${ext}`;

  if (action === 'share' && navigator.share && navigator.canShare) {
    try {
      const blob = await new Promise((res) => outCanvas.toBlob(res, mimeType, jpgQuality));
      const file = new File([blob], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `書道 Calligraphy: ${kanjiInfo?.kanji || '漢字'}`,
          text: `Japanese Calligraphy: ${kanjiInfo?.kanji || ''} (${kanjiInfo?.meaning || ''}) • Created with Casual Kanji Calligraphy`
        });
        return { success: true, method: 'share' };
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('Native share failed, falling back to download:', err);
      } else {
        return { success: false, aborted: true };
      }
    }
  }

  // ─── Direct download (PNG or JPG) ──────────────────────────────────────
  const link = document.createElement('a');
  link.download = filename;
  link.href = outCanvas.toDataURL(mimeType, jpgQuality);
  link.click();
  return { success: true, method: 'download', format };
}

// ─── Standalone HD download helper (for Gallery — no presentation mount) ──
// Downloads the saved imageData at a higher scale via a temporary canvas.
export async function downloadGalleryArtwork({ art, format = 'png', resolution = 'hd' }) {
  const scale = RESOLUTION_SCALE[resolution] ?? 2;
  const img = new Image();
  img.src = art.imageData;
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

  const outCanvas = document.createElement('canvas');
  outCanvas.width  = img.naturalWidth  * scale;
  outCanvas.height = img.naturalHeight * scale;
  const ctx = outCanvas.getContext('2d');
  ctx.drawImage(img, 0, 0, outCanvas.width, outCanvas.height);

  const kanjiSlug   = art.kanji || 'calligraphy';
  const resLabel    = resolution === 'print4k' ? '300dpi' : resolution === 'hd' ? 'hd' : 'std';
  const baseFilename = `shodo_${kanjiSlug}_${art.dateFormatted || Date.now()}_${resLabel}`;

  if (format === 'pdf') {
    const imgData     = outCanvas.toDataURL('image/jpeg', 0.92);
    const orientation = outCanvas.width >= outCanvas.height ? 'landscape' : 'portrait';
    const pdf = new jsPDF({ orientation, unit: 'mm', format: resolution === 'print4k' ? 'a3' : 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2;
    const ar = outCanvas.width / outCanvas.height;
    let iW, iH;
    if (ar >= availW / availH) { iW = availW; iH = iW / ar; }
    else { iH = availH; iW = iH * ar; }
    pdf.addImage(imgData, 'JPEG', margin + (availW - iW) / 2, margin + (availH - iH) / 2, iW, iH);
    pdf.save(`${baseFilename}.pdf`);
    return;
  }

  const mimeType   = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality    = format === 'jpg' ? 0.93 : 0.95;
  const link = document.createElement('a');
  link.download = `${baseFilename}.${format}`;
  link.href = outCanvas.toDataURL(mimeType, quality);
  link.click();
}

// ─── 1. Traditional 色紙 (Shikishi Art Board) ─────────────────────────
function renderShikishiBoard(ctx, w, h, mainCanvas, stamps, kanjiInfo, theme, styleName, stampName, dateInscription = '') {
  // Outer silk mount / border
  ctx.fillStyle = theme === 'shikkoku' ? '#090807' : '#2c2724';
  ctx.fillRect(0, 0, w, h);

  // Outer gold rim
  const m = 40;
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(m, m, w - m * 2, h - m * 2);

  // Shikishi paper background (warm ivory washi)
  const pad = 48;
  const paperW = w - pad * 2;
  const paperH = h - pad * 2;

  const isDarkPaper = theme === 'slate' || theme === 'shikkoku' || theme === 'indigo' || theme === 'crimson';
  ctx.fillStyle =
    theme === 'slate' ? '#1c1917' :
    theme === 'shikkoku' ? '#0c0a09' :
    theme === 'echizen' ? '#f7f1e3' :
    theme === 'torinoko' ? '#faf5ea' :
    theme === 'gasen' ? '#f5f4ef' :
    theme === 'gold' ? '#fdf8e6' :
    theme === 'crimson' ? '#450a0a' :
    theme === 'indigo' ? '#111827' :
    '#fcf8ec';
  ctx.fillRect(pad, pad, paperW, paperH);

  // Synthesize procedural Washi paper fiber texture
  drawWashiFiberTexture(ctx, pad, pad, paperW, paperH, isDarkPaper);

  // Gold leaf sunago flecks for echizen and gold leaf themes
  if (theme === 'echizen' || theme === 'gold') {
    drawGoldLeafFlecks(ctx, pad, pad, paperW, paperH);
  }

  // Draw user's painted canvas centered in the upper section respecting aspect ratio
  const maxW = paperW * 0.82;
  const maxH = paperH * 0.72;
  const aspect = mainCanvas.width / mainCanvas.height;
  let drawW, drawH;
  if (aspect >= 1) {
    drawW = Math.min(maxW, maxH * aspect);
    drawH = drawW / aspect;
  } else {
    drawH = Math.min(maxH, maxW / aspect);
    drawW = drawH * aspect;
  }
  const cx = pad + (paperW - drawW) / 2;
  const cy = pad + (maxH - drawH) / 2 + 30;

  ctx.drawImage(mainCanvas, cx, cy, drawW, drawH);

  // Draw stamps transferred to export space
  stamps.forEach((s) => {
    const scale = drawW / mainCanvas.width;
    const sx = cx + s.x * scale;
    const sy = cy + s.y * scale;
    drawHankoSeal(ctx, sx, sy, s.text, 56, s);
  });

  // If no stamps were manually placed, place signature stamp at bottom-right of paper
  if (stamps.length === 0) {
    drawHankoSeal(ctx, pad + paperW - 80, pad + paperH - 120, stampName || '雅号', 52);
  }

  // Traditional Inscription in Bottom Section
  const textColor = isDarkPaper ? '#f5f5f4' : '#292524';
  const subColor = isDarkPaper ? '#a8a29e' : '#78716c';

  if (kanjiInfo) {
    ctx.textAlign = 'left';
    ctx.fillStyle = textColor;
    ctx.font = 'bold 38px "Noto Serif JP", serif';
    ctx.fillText(kanjiInfo.kanji, pad + 50, pad + paperH - 110);

    ctx.font = '500 20px "Noto Serif JP", serif';
    ctx.fillStyle = subColor;
    const readings = [kanjiInfo.onyomi, kanjiInfo.kunyomi].filter((r) => r && r !== '—').join(' • ');
    ctx.fillText(`${kanjiInfo.meaning} • ${readings}`, pad + 105, pad + paperH - 118);

    ctx.font = 'italic 16px serif';
    ctx.fillText(`書体: ${styleName} • Casual Kanji Calligraphy`, pad + 105, pad + paperH - 90);
  }

  // Vertical Traditional Date Inscription (落款添書)
  if (dateInscription) {
    const colophonX = pad + paperW - 40;
    const colophonY = pad + 120;
    drawVerticalText(ctx, dateInscription, colophonX, colophonY, 17, isDarkPaper ? '#d6d3d1' : '#57534e');
  }
}

// ─── 2. Traditional 掛軸 (Hanging Scroll / Kakejiku) ──────────────────
function renderKakejikuScroll(ctx, w, h, mainCanvas, stamps, kanjiInfo, styleName, stampName, dateInscription = '') {
  // Brocade background (Dark Indigo or Antique Bronze Silk)
  const silkGrad = ctx.createLinearGradient(0, 0, w, 0);
  silkGrad.addColorStop(0, '#1c1b22');
  silkGrad.addColorStop(0.5, '#2b2938');
  silkGrad.addColorStop(1, '#1c1b22');
  ctx.fillStyle = silkGrad;
  ctx.fillRect(0, 0, w, h);

  // Top Hanging Rod (八双 Hassō)
  ctx.fillStyle = '#0a0a0c';
  ctx.fillRect(20, 30, w - 40, 18);
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(20, 34, 12, 10);
  ctx.fillRect(w - 32, 34, 12, 10);

  // Central Rice Paper Scroll Surface (本紙 Honshi)
  const honshiX = 80;
  const honshiY = 140;
  const honshiW = w - honshiX * 2;
  const honshiH = h - 320;

  // Gold damask inner trim
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(honshiX - 6, honshiY - 6, honshiW + 12, honshiH + 12);

  // Rice paper ground
  ctx.fillStyle = '#faf6ea';
  ctx.fillRect(honshiX, honshiY, honshiW, honshiH);
  drawWashiFiberTexture(ctx, honshiX, honshiY, honshiW, honshiH, false);

  // Draw main kanji artwork centered respecting aspect ratio
  const maxW = honshiW * 0.90;
  const maxH = honshiH * 0.76;
  const aspect = mainCanvas.width / mainCanvas.height;
  let drawW, drawH;
  if (aspect >= maxW / maxH) {
    drawW = maxW;
    drawH = drawW / aspect;
  } else {
    drawH = maxH;
    drawW = drawH * aspect;
  }
  const drawX = honshiX + (honshiW - drawW) / 2;
  const drawY = honshiY + 40;
  ctx.drawImage(mainCanvas, drawX, drawY, drawW, drawH);

  // Bottom info inscription on scroll
  ctx.fillStyle = '#262626';
  ctx.font = 'bold 32px "Noto Serif JP", serif';
  ctx.textAlign = 'center';
  if (kanjiInfo) {
    ctx.fillText(`${kanjiInfo.kanji} — ${kanjiInfo.meaning}`, w / 2, honshiY + honshiH - 85);
    ctx.font = '18px "Noto Serif JP", serif';
    ctx.fillStyle = '#525252';
    const reading = kanjiInfo.onyomi !== '—' ? kanjiInfo.onyomi : kanjiInfo.kunyomi;
    ctx.fillText(`音訓: ${reading || ''}  |  書体: ${styleName}`, w / 2, honshiY + honshiH - 55);
  }

  // Red Hanko Seals
  stamps.forEach((s) => {
    const scale = drawW / mainCanvas.width;
    const sx = drawX + s.x * scale;
    const sy = drawY + s.y * scale;
    drawHankoSeal(ctx, sx, sy, s.text, 54, s);
  });

  if (stamps.length === 0) {
    drawHankoSeal(ctx, honshiX + honshiW - 75, honshiY + honshiH - 75, stampName || '雅号', 52);
  }

  // Vertical Colophon Date on Hanging Scroll
  if (dateInscription) {
    drawVerticalText(ctx, dateInscription, honshiX + 45, honshiY + 140, 18, '#44403c');
  }

  // Bottom Wooden Roller Bar (軸先 Jikusaki)
  const rollerY = h - 110;
  ctx.fillStyle = '#141416';
  ctx.fillRect(30, rollerY, w - 60, 36);
  // Gold caps on roller
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(10, rollerY - 3, 22, 42);
  ctx.fillRect(w - 32, rollerY - 3, 22, 42);
}

// ─── 3. Clean Artwork Export ───────────────────────────────────────────
function renderCleanArtwork(ctx, w, h, mainCanvas, stamps, theme, stampName, dateInscription = '') {
  const isDarkPaper = theme === 'slate' || theme === 'shikkoku' || theme === 'indigo' || theme === 'crimson';
  // Theme Background
  ctx.fillStyle =
    theme === 'slate' ? '#1c1917' :
    theme === 'shikkoku' ? '#0c0a09' :
    theme === 'echizen' ? '#f7f1e3' :
    theme === 'torinoko' ? '#faf5ea' :
    theme === 'gasen' ? '#f5f4ef' :
    theme === 'gold' ? '#fdf8e6' :
    theme === 'indigo' ? '#1e1b4b' :
    theme === 'crimson' ? '#450a0a' :
    '#fbf8ee';
  ctx.fillRect(0, 0, w, h);

  drawWashiFiberTexture(ctx, 0, 0, w, h, isDarkPaper);

  if (theme === 'echizen' || theme === 'gold') {
    drawGoldLeafFlecks(ctx, 0, 0, w, h);
  }

  ctx.drawImage(mainCanvas, 0, 0, w, h);

  stamps.forEach((s) => {
    const scale = w / mainCanvas.width;
    drawHankoSeal(ctx, s.x * scale, s.y * scale, s.text, 52, s);
  });

  if (stamps.length === 0) {
    drawHankoSeal(ctx, w - 70, h - 70, stampName || '雅号', 48);
  }

  if (dateInscription) {
    drawVerticalText(ctx, dateInscription, w - 40, 60, 16, isDarkPaper ? '#d6d3d1' : '#57534e');
  }
}

// ─── Vertical Japanese Calligraphy Inscription Renderer ──────────────────
export function drawVerticalText(ctx, text, x, startY, fontSize = 18, color = '#3e3731') {
  if (!text) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 ${fontSize}px "Noto Serif JP", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let currY = startY;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ' || ch === '　') {
      currY += fontSize * 0.75;
    } else {
      ctx.fillText(ch, x, currY);
      currY += fontSize * 1.18;
    }
  }
  ctx.restore();
}

// ─── Authentic Gold Leaf (砂子 Sunago) Fleck Renderer ──────────────────
export function drawGoldLeafFlecks(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const fleckCount = Math.floor((w * h) / 4000);
  for (let i = 0; i < fleckCount; i++) {
    const fx = x + Math.random() * w;
    const fy = y + Math.random() * h;
    const fsize = 1.2 + Math.random() * 3.5;
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(218, 165, 32, 0.55)' : 'rgba(255, 215, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, fsize, fsize * (0.4 + Math.random() * 0.6), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ─── 4. Traditional 床の間 (Tokonoma Japanese Alcove Room View) ─────────
function renderTokonomaView(ctx, w, h, mainCanvas, stamps, kanjiInfo, styleName, stampName, dateInscription = '') {
  // Earthen Sand Plaster Wall (土壁 / Tsuchikabe)
  const wallGrad = ctx.createLinearGradient(0, 0, w, h);
  wallGrad.addColorStop(0, '#e3dcd1');
  wallGrad.addColorStop(1, '#c8bfae');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle sand plaster stippling
  ctx.fillStyle = 'rgba(100, 80, 50, 0.04)';
  for (let i = 0; i < 1800; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Right Pillar (床柱 Tokobashira) - Rustic polished cedar trunk
  const pillarW = 90;
  const pillarX = w - pillarW;
  const pillarGrad = ctx.createLinearGradient(pillarX, 0, w, 0);
  pillarGrad.addColorStop(0, '#2c1810');
  pillarGrad.addColorStop(0.3, '#4a2c1d');
  pillarGrad.addColorStop(0.7, '#382015');
  pillarGrad.addColorStop(1, '#1b0e0a');
  ctx.fillStyle = pillarGrad;
  ctx.fillRect(pillarX, 0, pillarW, h);

  // Pillar soft shadow on wall
  const pShadow = ctx.createLinearGradient(pillarX - 35, 0, pillarX, 0);
  pShadow.addColorStop(0, 'rgba(0,0,0,0)');
  pShadow.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = pShadow;
  ctx.fillRect(pillarX - 35, 0, 35, h);

  // Bottom Tatami Mat Flooring (畳 Tatami & 畳縁 Tatami-beri)
  const tatamiH = 160;
  const tatamiY = h - tatamiH;

  // Polished Tokonoma Board (床板 Tokoita)
  ctx.fillStyle = '#24140e';
  ctx.fillRect(0, tatamiY - 24, w - pillarW, 24);

  // Tatami grass surface
  const tatamiGrad = ctx.createLinearGradient(0, tatamiY, 0, h);
  tatamiGrad.addColorStop(0, '#b8b488');
  tatamiGrad.addColorStop(1, '#9b966c');
  ctx.fillStyle = tatamiGrad;
  ctx.fillRect(0, tatamiY, w, tatamiH);

  // Tatami brocade edge band (畳縁)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, tatamiY, w, 28);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, tatamiY + 28, w, 3);

  // Center the Hanging Scroll inside the Tokonoma
  const scrollW = 540;
  const scrollH = 1100;
  const scrollX = (w - pillarW - scrollW) / 2;
  const scrollY = 80;

  // Soft hanging drop shadow behind scroll
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = '#1c1b22';
  ctx.fillRect(scrollX, scrollY, scrollW, scrollH);
  ctx.restore();

  // Hanging Ribbon (風帯 Fūtai)
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(scrollX + 80, scrollY - 20, 16, 120);
  ctx.fillRect(scrollX + scrollW - 96, scrollY - 20, 16, 120);

  // Inner Scroll Paper
  const honW = scrollW - 90;
  const honH = scrollH - 260;
  const honX = scrollX + 45;
  const honY = scrollY + 120;

  // Gold damask trim
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(honX - 4, honY - 4, honW + 8, honH + 8);

  ctx.fillStyle = '#faf6ea';
  ctx.fillRect(honX, honY, honW, honH);
  drawWashiFiberTexture(ctx, honX, honY, honW, honH, false);

  // Draw Artwork in scroll
  const aspect = mainCanvas.width / mainCanvas.height;
  let drawW, drawH;
  const maxW = honW * 0.88;
  const maxH = honH * 0.72;
  if (aspect >= 1) {
    drawW = Math.min(maxW, maxH * aspect);
    drawH = drawW / aspect;
  } else {
    drawH = Math.min(maxH, maxW / aspect);
    drawW = drawH * aspect;
  }
  const cx = honX + (honW - drawW) / 2;
  const cy = honY + 40;
  ctx.drawImage(mainCanvas, cx, cy, drawW, drawH);

  // Stamps
  stamps.forEach((s) => {
    const scale = drawW / mainCanvas.width;
    drawHankoSeal(ctx, cx + s.x * scale, cy + s.y * scale, s.text, 44, s);
  });
  if (stamps.length === 0) {
    drawHankoSeal(ctx, honX + honW - 60, honY + honH - 60, stampName || '雅号', 42);
  }

  // Date inscription
  if (dateInscription) {
    drawVerticalText(ctx, dateInscription, honX + 32, honY + 110, 15, '#44403c');
  }

  // Wooden bottom roller
  const rY = scrollY + scrollH - 35;
  ctx.fillStyle = '#0f0e11';
  ctx.fillRect(scrollX - 25, rY, scrollW + 50, 32);
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(scrollX - 35, rY - 2, 16, 36);
  ctx.fillRect(scrollX + scrollW + 19, rY - 2, 16, 36);
}

// ─── 5. Traditional 額装 (Framed Lacquer Wooden Plaque) ─────────────────
function renderFramedPlaque(ctx, w, h, mainCanvas, stamps, kanjiInfo, theme, styleName, stampName, dateInscription = '') {
  // Gallery wall background (warm studio beige)
  ctx.fillStyle = '#eee9e0';
  ctx.fillRect(0, 0, w, h);

  // Frame outer drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetX = 10;
  ctx.shadowOffsetY = 20;

  const m = 60;
  const fw = w - m * 2;
  const fh = h - m * 2;

  // Dark Urushi Walnut Wood Frame (木製漆額)
  const woodGrad = ctx.createLinearGradient(m, m, m + fw, m + fh);
  woodGrad.addColorStop(0, '#2d1810');
  woodGrad.addColorStop(0.5, '#422419');
  woodGrad.addColorStop(1, '#1f100a');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(m, m, fw, fh);
  ctx.restore();

  // Brass frame corner accents
  ctx.fillStyle = '#c5a059';
  const cSize = 36;
  ctx.fillRect(m, m, cSize, 6);
  ctx.fillRect(m, m, 6, cSize);
  ctx.fillRect(m + fw - cSize, m, cSize, 6);
  ctx.fillRect(m + fw - 6, m, 6, cSize);
  ctx.fillRect(m, m + fh - 6, cSize, 6);
  ctx.fillRect(m, m + fh - cSize, 6, cSize);
  ctx.fillRect(m + fw - cSize, m + fh - 6, cSize, 6);
  ctx.fillRect(m + fw - 6, m + fh - cSize, 6, cSize);

  // Inner Gold Bevel
  const b = 32;
  ctx.fillStyle = '#b8923a';
  ctx.fillRect(m + b, m + b, fw - b * 2, fh - b * 2);

  // Silk Mat Board (布マット)
  const mat = 42;
  const matX = m + mat;
  const matY = m + mat;
  const matW = fw - mat * 2;
  const matH = fh - mat * 2;
  ctx.fillStyle = '#f8f4ea';
  ctx.fillRect(matX, matY, matW, matH);
  drawWashiFiberTexture(ctx, matX, matY, matW, matH, false);

  // Centered Artwork
  const innerPad = 40;
  const availW = matW - innerPad * 2;
  const availH = matH - innerPad * 2;
  const aspect = mainCanvas.width / mainCanvas.height;
  let drawW, drawH;
  if (aspect >= availW / availH) {
    drawW = availW;
    drawH = drawW / aspect;
  } else {
    drawH = availH;
    drawW = drawH * aspect;
  }
  const cx = matX + (matW - drawW) / 2;
  const cy = matY + (matH - drawH) / 2;

  // Thin gold fillet border around artwork
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(cx - 3, cy - 3, drawW + 6, drawH + 6);

  ctx.drawImage(mainCanvas, cx, cy, drawW, drawH);

  // Stamps
  stamps.forEach((s) => {
    const scale = drawW / mainCanvas.width;
    drawHankoSeal(ctx, cx + s.x * scale, cy + s.y * scale, s.text, 50, s);
  });
  if (stamps.length === 0) {
    drawHankoSeal(ctx, cx + drawW - 55, cy + drawH - 55, stampName || '雅号', 48);
  }

  // Date inscription
  if (dateInscription) {
    drawVerticalText(ctx, dateInscription, cx + drawW + 24, cy + 30, 16, '#57534e');
  }
}

// ─── Hanko Inkan Vermilion Seal Renderer (Square, Circle, Gourd) ───────
export function drawHankoSeal(ctx, x, y, text, size = 48, options = {}) {
  const shape = (options && options.shape) || 'square'; // 'square' | 'circle' | 'gourd'
  const style = (options && options.style) || 'hakubun'; // 'hakubun' (白文) | 'shubun' (朱文)
  const weathering = (options && options.weathering) || 'vintage'; // 'vintage' | 'clean'

  ctx.save();
  const vermilion = '#c23616';

  ctx.lineWidth = style === 'shubun' ? Math.max(2.8, size * 0.08) : 2.5;
  ctx.strokeStyle = vermilion;

  // Draw seal outer contour
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(x, y, size * 0.48, 0, Math.PI * 2);
  } else if (shape === 'gourd') {
    const topR = size * 0.32;
    const botR = size * 0.44;
    const topY = y - size * 0.18;
    const botY = y + size * 0.18;
    ctx.arc(x, topY, topR, -Math.PI * 0.7, Math.PI * 0.7);
    ctx.arc(x, botY, botR, -Math.PI * 0.3, Math.PI * 1.3);
    ctx.closePath();
  } else {
    const r = Math.max(4, Math.round(size * 0.12));
    ctx.roundRect(x - size / 2, y - size / 2, size, size, r);
  }

  if (style === 'hakubun') {
    // 白文 (Intaglio): solid red seal with carved white glyphs
    ctx.fillStyle = vermilion;
    ctx.fill();
    ctx.stroke();

    if (weathering === 'vintage') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      for (let i = 0; i < 4; i++) {
        const nx = x + Math.sin(i * 1.9) * size * 0.44;
        const ny = y + Math.cos(i * 2.3) * size * 0.44;
        ctx.fillRect(nx, ny, 2.5, 2.5);
      }
    }
    ctx.fillStyle = '#ffffff';
  } else {
    // 朱文 (Relief): translucent seal ground, red glyphs and red perimeter
    ctx.fillStyle = 'rgba(194, 54, 22, 0.08)';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = vermilion;
  }

  // Draw characters inside seal
  const cleanText = (text || '雅').slice(0, 4);
  if (cleanText.length <= 2) {
    ctx.font = `900 ${Math.round(size * 0.44)}px "Noto Serif JP", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanText, x, y + 1);
  } else {
    ctx.font = `900 ${Math.round(size * 0.32)}px "Noto Serif JP", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const c1 = cleanText[0] || '';
    const c2 = cleanText[1] || '';
    const c3 = cleanText[2] || '';
    const c4 = cleanText[3] || '';
    const off = size * 0.22;
    ctx.fillText(c1, x - off, y - off);
    ctx.fillText(c2, x + off, y - off);
    ctx.fillText(c3, x - off, y + off);
    ctx.fillText(c4, x + off, y + off);
  }

  ctx.restore();
}

// ─── Procedural Washi Paper Fiber Simulation ─────────────────────────
function drawWashiFiberTexture(ctx, x, y, w, h, isDark = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Mulberry / Kouzo fiber streaks
  const fiberCount = Math.floor((w * h) / 1200);
  ctx.lineWidth = 0.8;

  for (let i = 0; i < fiberCount; i++) {
    const fx = x + Math.random() * w;
    const fy = y + Math.random() * h;
    const len = 4 + Math.random() * 12;
    const angle = Math.random() * Math.PI * 2;

    ctx.strokeStyle = isDark
      ? `rgba(255, 255, 255, ${0.02 + Math.random() * 0.04})`
      : `rgba(140, 115, 80, ${0.03 + Math.random() * 0.05})`;

    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(
      fx + Math.cos(angle) * (len / 2) + (Math.random() - 0.5) * 4,
      fy + Math.sin(angle) * (len / 2) + (Math.random() - 0.5) * 4,
      fx + Math.cos(angle) * len,
      fy + Math.sin(angle) * len
    );
    ctx.stroke();
  }

  // Micro paper grain speckles
  const speckleCount = Math.floor((w * h) / 3000);
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(120, 95, 60, 0.035)';
  for (let j = 0; j < speckleCount; j++) {
    const sx = x + Math.random() * w;
    const sy = y + Math.random() * h;
    const sr = 0.5 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
