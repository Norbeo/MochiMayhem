// Publicités AdMob : récompensée (résurrection, gains x2, relance, bonus boutique) et interstitielle (retour au menu).
// En navigateur, une pub simulée est affichée par l'UI (hooks.ad) pour tester tout le parcours.
import { CONFIG } from '../config.js';
import { isNative, platform, hooks } from './platform.js';
import { adsAllowed, runConsent } from './consent.js';
import { loadSave, persist, todayStr } from '../core/storage.js';
import { hasVip } from './iap.js';

let ready = false;
let AdMobMod = null;
let rewardedLoaded = false;
let interLoaded = false;
let rewardedFlag = false;

const ids = () => CONFIG.ads[platform()] || CONFIG.ads.android;

export async function initAds() {
  const ok = await runConsent();
  if (!isNative()) {
    ready = true;
    return;
  }
  if (!ok) return;
  try {
    AdMobMod = await import('@capacitor-community/admob');
    const { AdMob, RewardAdPluginEvents, InterstitialAdPluginEvents } = AdMobMod;
    await AdMob.initialize({ initializeForTesting: CONFIG.ads.testMode, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false });
    await AdMob.addListener(RewardAdPluginEvents.Loaded, () => (rewardedLoaded = true));
    await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => (rewardedLoaded = false));
    await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (rewardedFlag = true));
    await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => (interLoaded = true));
    await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => (interLoaded = false));
    ready = true;
    preloadRewarded();
    preloadInterstitial();
  } catch (e) {
    console.warn('[ads] init', e);
  }
}

async function preloadRewarded() {
  if (!AdMobMod) return;
  try {
    rewardedLoaded = false;
    await AdMobMod.AdMob.prepareRewardVideoAd({ adId: ids().rewarded, isTesting: CONFIG.ads.testMode });
  } catch (e) {
    rewardedLoaded = false;
  }
}

async function preloadInterstitial() {
  if (!AdMobMod) return;
  try {
    interLoaded = false;
    await AdMobMod.AdMob.prepareInterstitial({ adId: ids().interstitial, isTesting: CONFIG.ads.testMode });
  } catch (e) {
    interLoaded = false;
  }
}

/** Une pub récompensée peut-elle être proposée ? (le bouton est masqué sinon) */
export function rewardedAvailable() {
  if (!isNative()) return ready;
  return ready && adsAllowed();
}

/** Affiche une pub récompensée. Retourne true uniquement si la récompense a été gagnée. */
export async function showRewarded(placement) {
  if (!isNative()) {
    if (window.__autoReward) return true; // tests automatisés
    return hooks.ad ? hooks.ad('rewarded', placement) : true;
  }
  if (!ready || !AdMobMod) return false;
  const { AdMob, RewardAdPluginEvents } = AdMobMod;
  try {
    if (!rewardedLoaded) await preloadRewarded();
    rewardedFlag = false;
    const dismissed = new Promise((res) => {
      AdMob.addListener(RewardAdPluginEvents.Dismissed, () => res()).then((h) => setTimeout(() => h.remove(), 120000));
    });
    const item = await AdMob.showRewardVideoAd();
    if (item) rewardedFlag = true;
    await Promise.race([dismissed, new Promise((r) => setTimeout(r, 1500))]);
    const got = rewardedFlag;
    preloadRewarded();
    return got;
  } catch (e) {
    console.warn('[ads] rewarded', e);
    preloadRewarded();
    return false;
  }
}

/** Interstitielle au retour au menu : jamais en VIP, jamais avant la 4e partie, espacée. */
export async function maybeShowInterstitial() {
  const save = loadSave();
  const A = CONFIG.ads;
  if (hasVip()) return false;
  save.ads.runsSinceInter++;
  persist();
  if (save.ads.totalRuns < A.interstitialMinRuns) return false;
  if (save.ads.runsSinceInter < A.interstitialEveryRuns) return false;
  if (Date.now() - save.ads.lastInterAt < A.interstitialMinGapMs) return false;
  if (!isNative()) {
    if (window.__autoReward) return false;
    if (hooks.ad) await hooks.ad('interstitial', 'menu');
  } else {
    if (!ready || !AdMobMod || !interLoaded) return false;
    try {
      await AdMobMod.AdMob.showInterstitial();
      preloadInterstitial();
    } catch (e) {
      return false;
    }
  }
  save.ads.runsSinceInter = 0;
  save.ads.lastInterAt = Date.now();
  persist();
  return true;
}

/** Quota quotidien de pubs « pièces bonus » dans la boutique. */
export function bonusAdsLeft() {
  const save = loadSave();
  const today = todayStr();
  if (save.ads.bonusDate !== today) {
    save.ads.bonusDate = today;
    save.ads.bonusCount = 0;
  }
  return Math.max(0, CONFIG.ads.dailyBonusAds - save.ads.bonusCount);
}

export function useBonusAd() {
  const save = loadSave();
  bonusAdsLeft();
  save.ads.bonusCount++;
  persist();
}

export { runConsent };
