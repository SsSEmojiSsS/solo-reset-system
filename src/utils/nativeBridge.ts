import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Configures the native Android/iOS StatusBar to match the obsidian theme (#030712)
 * with crisp light icons (`Style.Dark` in Capacitor means dark background / light icons).
 */
export async function initNativeSystemUI(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#030712' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Ignore if platform does not support one of the StatusBar calls
  }
}
