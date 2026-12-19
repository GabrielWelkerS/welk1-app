import type { CapacitorConfig } from '@capacitor/cli';
import { _android } from '@playwright/test';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'welk1-app',
  webDir: 'www',
  android: {
    allowMixedContent: true,
  },
  plugins: {
    CapacitorSQLite: {
      androidIsEncryption: false
    }
  }
};

export default config;
