import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Register PWA service worker in web browsers (skip inside native Capacitor shell)
if (typeof window !== 'undefined' && !window.Capacitor?.isNativePlatform?.()) {
  registerSW({ immediate: true });
}

// ── Capacitor StatusBar: extend behind the status bar on Android/iOS ──────────
// Runs only inside a native Capacitor shell; silently skipped in browser.
async function initNativeChrome() {
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    // Render web content edge-to-edge under the status bar (沈浸モード)
    await StatusBar.setOverlaysWebView({ overlay: true });
    // Keep status bar icons light (amber background = dark bar text unreadable)
    await StatusBar.setStyle({ style: Style.Dark });
    // Tint the translucent bar with a semi-transparent amber wash
    await StatusBar.setBackgroundColor({ color: '#78350f' });
  } catch (_) {
    // Not inside Capacitor (browser dev) — ignore silently
  }
}
initNativeChrome();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
