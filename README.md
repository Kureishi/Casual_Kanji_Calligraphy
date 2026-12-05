# 🖌️ Kanji Fude (書道) — Casual Japanese Calligraphy Studio

An authentic, responsive Japanese calligraphy (Shodō) web and mobile application built with React, Vite, HTML5 Canvas, and Capacitor. Practice single kanji across all JLPT levels (N5–N1), master stroke orders with animated guidance, compose multi-character four-kanji idioms (*Yojijukugo*), carve custom red seals (*Hanko*), and export finished masterpieces mounted on traditional hanging scrolls (*Kakejiku*) or framed screens (*Hengaku*).

---

## 🌟 Key Features

- **Realistic Brush & Ink Engine**: Velocity-responsive stroke widths, natural bristle streaks (*Hihaku* / 飛白), bleeding absorption (*Nijimi* / 滲み), wet ink drying sheen, and authentic ink tones (Carbon, Indigo, Sepia, Vermilion, Gold leaf flecks).
- **Authentic Calligraphy Brushwork & Mechanics**:
  - **Corner Turns (*Ore* 折 / 頓挫 *Tonzā*)**: Detects sharp angular direction changes (>60°), breaks the spline to eliminate mushy curves, and deposits a firm ink shoulder at the vertex with tactile haptic feedback.
  - **Three-Stage Dynamics (三過折)**: 45° chisel *Kihitsu* (起筆) entry, centered-tip *Sōhitsu* (送筆) transit, and distinct *Shūhitsu* (終筆) releases (*Tome* 止め, *Hane* 跳ね hook snaps, and *Harai* はらい sweeps).
  - **Rightward Swell & Sweep (*Migi-harai* 右はらい / 波磔 *Hatakuseki*)**: Natural belly expansion on downward-right strokes tapering out to a sharp needle tail.
  - **Cursive Air Trails (*Kimyaku* 気脈 / 連綿 *Renmen*)**: Subtle ethereal ink-breath hairlines connecting consecutive strokes in Gyōsho (行書) and Sōsho (草書).
  - **Real-Time Technique Recognition Badges**: Floating calligraphic seal chips that evaluate finished strokes into classical categories (側・点, 勒・横画, 努・縦画, 趯・跳ね, 掠・左払い, 磔・右払い, 折・角) with qualitative merit badges.
- **Eiji Happō (永字八法) Curriculum Mode**: Dedicated practice studio for the Eight Foundational Principles of East Asian calligraphy, complete with ancient brush metaphors, 3-phase hand dynamics, and stylus execution tips.
- **Interactive Guides & Grid Overlays**: Switchable calligraphy practice grids including Tian-zi-ge (田), Mi-zi-ge 8-star star grid (米), Cross (十), and Ruled Lines (行), plus ancient Kanji etymology cards (Oracle bone & Bronze scripts).
- **Vocabulary & Native Audio Pronunciation**: Dedicated slide-over Vocabulary drawer, individual On'yomi and Kun'yomi speech chips, and rich multi-word compound vocabulary panels with furigana readings and Web Speech API synthesis.
- **Precision Canvas Tools**: Local eraser brush tool with full undo/redo history, smooth pan & zoom navigation (up to 300%), and stroke complexity filters with card badges.
- **Masterpiece Gallery & Slideshow**:
  - Filter saved artworks by script calligraphy style (楷書, 行書, 草書, 隷書, 篆書, 墨象), paper mount format (色紙, 短冊, 扁額), and live text search (kanji, English meaning, reading, or personalized Hanko seal).
  - Fullscreen Lightbox & Autoplay Slideshow with interactive thumbnail filmstrip, native Japanese speech audio playback, zoom controls, one-click clipboard copying (`image/png`), and native mobile sharing.
- **Japanese Atelier Aesthetic Suite (日本の伝統美学)**:
  - **Tokonoma Canvas Mounting & Gold Bevel Rim (*Fukurin* 覆輪)**: Museum-grade alcove presentation with authentic gilded shikishi beveled edge and multi-layer depth shadow.
  - **Classical Inkstone Floating Dock (*Suzuri* 硯 & *Fude-oki* 筆置き)**: River-slate lacquer dock styling with gold crest embossing.
  - **Washi-Laminated Glassmorphism**: Translucent cream-tinted washi panels in light mode and deep urushi lacquer surfaces in dark mode with 16–20px diffuse backdrop blur.
  - **Traditional Color Palette (*Dentō-shoku* 日本の伝統色)**: Vermilion (*Shu-iro* 朱色 `#c23616`), Amber (*Kohaku* 琥珀 `#8c430e`), Golden Marigold (*Yamabuki* 山吹 `#d97706`), Bamboo (*Aotake* 青竹 `#15803d`), and Deep Indigo (*Kachi-iro* 勝ち色 `#1e3a5f`).
  - **Cinnabar Hanko Stamp Realism**: Seal ink settling with paper fiber multiply blend mode on raw washi.
  - **Ma (間) Negative Space & Classical Typography**: Harmonious spacing and serif crests honoring classical Japanese craftsmanship.
- **Traditional Formats & Mounts**:
  - **Aspect Ratios**: Square (*Shikishi* 1:1), Vertical poetry strip (*Tanzaku* 1:3), and Horizontal temple plaque (*Hengaku* 16:9).
  - **Washi Papers**: Echizen Raw (生漉), Kozo Mulberry (楮紙), Torinoko Silk (鳥の子), and Aged Vintage (古紙).
  - **Tokonoma Exhibition & Export**: High-resolution PNG and PDF exports with custom mounting silks (*Kireji*), gold-flecked mats, wooden rollers (*Jiku*), and Reiwa imperial date colophons (落款).
- **Custom Hanko Studio**: Carve square or oval Vermilion seals (朱文 / 白文) with personalized kanji, border styles, and place them anywhere on your scroll.
- **Yojijukugo (四字熟語) Mode**: Multi-character continuous scroll mode for classical Japanese idioms with paged navigation.
- **Zen Ambience & Haptics**: Procedural nature soundscapes (Kyoto Temple Rain, Bamboo Wind Chimes, Suikinkutsu Water Drops) generated via the Web Audio API, paired with subtle tactile brush vibration on mobile devices.

---

## 📋 Prerequisites

Before running the project, ensure you have installed:

- **[Node.js](https://nodejs.org/)** (v18.0.0 or higher recommended)
- **npm** (included with Node.js) or **pnpm** / **yarn**
- *(Optional for Android builds)*:
  - **[Android Studio](https://developer.android.com/studio)** (Giraffe or newer)
  - **Java Development Kit (JDK 17+)**
  - Android SDK Platform Tools (API 33+)

---

## 🚀 How to Run

### 1. Clone & Install Dependencies

```bash
# Navigate to the project root directory
cd Casual_Kanji_Calligraphy

# Install npm packages
npm install
```

### 2. Run the Local Development Server

Start Vite's Hot Module Replacement (HMR) local development server:

```bash
npm run dev
```

Once started, open your browser and navigate to:
```
http://localhost:5173
```
*(The port may adjust automatically if 5173 is currently in use).*

### 3. Build for Production

To create an optimized, minified production bundle in the `dist/` directory:

```bash
npm run build
```

To locally preview the generated production build:

```bash
npm run preview
```

---

## 📱 How to Run on Android (Capacitor)

The application includes an Android project configured with **Capacitor**.

### 1. Build Web Assets and Sync to Android

Whenever you modify web source files, build the distribution bundle and copy it to the Android native project:

```bash
# 1. Build the production web assets
npm run build

# 2. Sync web assets and plugins to the native Android directory
npx cap sync android
```

### 2. Open in Android Studio

Launch the native Android project in Android Studio:

```bash
npx cap open android
```

From Android Studio, you can:
- Run the app directly on an attached physical Android device via USB debugging.
- Run on an Android Virtual Device (AVD Emulator).
- Build a debug or signed release APK: **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

### 3. Live Reload on Android (Optional Dev Workflow)

To test changes on a connected Android device or emulator with live reloading, configure `capacitor.config.json` with your local development server IP:

```json
{
  "server": {
    "url": "http://YOUR_LOCAL_IP:5173",
    "cleartext": true
  }
}
```
Then run:
```bash
npx cap run android
```

---

## ⌨️ Shortcuts & Controls

| Shortcut / Gesture | Action |
| :--- | :--- |
| `Ctrl + Z` / `Cmd + Z` | Undo last brush stroke, erase, or stamp |
| `Ctrl + Y` / `Cmd + Shift + Z` | Redo undone stroke |
| `E` / `B` | Toggle Eraser (`E`) / Switch back to Brush (`B`) |
| `Space + Drag` or Middle-Click | Smoothly pan across canvas |
| `+` / `-` | Zoom in / Zoom out canvas (100% to 300%) |
| `0` | Reset Zoom & Pan to default (100%) |
| `Esc` | Exit Zen Focus mode / Close open drawers or Gallery Lightbox |
| `Space` *(in Gallery Lightbox)* | Pause / Resume autoplay slideshow |
| `←` / `→` *(in Gallery Lightbox)* | Navigate to Previous / Next saved artwork |
| **Pinch-to-zoom / Two-finger drag** | Pan and zoom canvas on touch tablets and smartphones |
| **Stylus / Apple Pencil / S-Pen** | Pressure-sensitive stroke thickness scaling |
| **Stylus Hover** | Real-time brush radius cursor preview ring |
| **Stylus Barrel Button / Eraser End** | Click barrel button or flip to eraser end to toggle Eraser tool |
| **Palm Rejection** | Automatic touch rejection while stylus is in contact with screen |

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Mobile Container**: [Capacitor](https://capacitorjs.com/)
- **Audio**: Web Audio API (Synthesized procedural soundscapes)
- **Exporting**: HTML5 Canvas 2D API + [jsPDF](https://github.com/parallax/jsPDF) + [canvas-confetti](https://github.com/catdad/canvas-confetti)
- **Stroke Data**: KanjiVG Vector Database
