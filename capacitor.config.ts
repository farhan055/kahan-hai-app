import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.kahanhai.app',
  appName: 'Kahan Hai?',
  webDir: 'android-web',
  backgroundColor: '#EEF4FF',
  loggingBehavior: 'none',
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  server: {
    url: 'https://v0-kahanhai.vercel.app',
    cleartext: false,
    allowNavigation: ['v0-kahanhai.vercel.app'],
  },
  plugins: {
    StatusBar: {
      backgroundColor: '#EEF4FF',
      style: 'DARK',
      overlaysWebView: false,
    },
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#EEF4FF',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Keyboard: {
      resize: 'body',
      style: 'DARK',
      resizeOnFullScreen: true,
    },
  },
}

export default config
