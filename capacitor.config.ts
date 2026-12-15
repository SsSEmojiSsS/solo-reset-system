import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.soloreset.system',
  appName: 'SYSTEM: 66 Gün',
  webDir: 'dist',
  backgroundColor: '#030712',
  android: {
    backgroundColor: '#030712',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#030712',
      overlaysWebView: false,
    },
  },
};

export default config;
