import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: process.env.MBIRA_ANDROID_APPLICATION_ID || "com.starmother.mbiraapp",
  appName: process.env.MBIRA_ANDROID_APP_NAME || "Mbira Bliss",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
