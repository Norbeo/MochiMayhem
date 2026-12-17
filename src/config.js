// Configuration centrale. Remplacer les identifiants de test par les vrais avant publication (voir README).
// Les valeurs de production se passent par variables d'environnement Vite (VITE_*) au moment du build.
const env = import.meta.env || {};

export const CONFIG = {
  appId: 'com.norbeo.mochimayhem',
  appName: 'Mochi Mayhem',
  version: '0.1.0',
  privacyUrl: env.VITE_PRIVACY_URL || 'https://norbeo.github.io/Mochi-Mayhem/privacy.html',
  ads: {
    // Identifiants de test officiels Google : aucune pub réelle, aucun risque de suspension de compte.
    testMode: env.VITE_ADS_PROD !== '1',
    android: {
      rewarded: env.VITE_ADMOB_ANDROID_REWARDED || 'ca-app-pub-3940256099942544/5224354917',
      interstitial: env.VITE_ADMOB_ANDROID_INTERSTITIAL || 'ca-app-pub-3940256099942544/1033173712',
    },
    ios: {
      rewarded: env.VITE_ADMOB_IOS_REWARDED || 'ca-app-pub-3940256099942544/1712485313',
      interstitial: env.VITE_ADMOB_IOS_INTERSTITIAL || 'ca-app-pub-3940256099942544/4411468910',
    },
    // Règles d'affichage des interstitiels (jamais pendant une partie).
    interstitialMinRuns: 4, // pas avant la 4e partie
    interstitialEveryRuns: 3, // au plus 1 toutes les 3 parties
    interstitialMinGapMs: 4 * 60 * 1000,
    maxRerollsPerRun: 2,
    dailyBonusAds: 3,
  },
  iap: {
    revenueCatKeyAndroid: env.VITE_REVENUECAT_ANDROID_KEY || 'goog_REPLACE_ME',
    revenueCatKeyIos: env.VITE_REVENUECAT_IOS_KEY || 'appl_REPLACE_ME',
    products: { starter: 'starter_pack', vip: 'vip_pass' },
    entitlements: { starter: 'starter', vip: 'vip' },
    // Prix affichés en mode web/simulation uniquement (en natif, le prix vient du store).
    fallbackPrices: { starter: '2,99 €', vip: '4,99 €' },
  },
  starterPack: { coins: 3000, hero: 'pudding', weapon: 'leaf' },
};
