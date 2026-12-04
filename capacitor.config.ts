import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zauq.biryani.pos',
  appName: 'Zauq Biryani POS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
