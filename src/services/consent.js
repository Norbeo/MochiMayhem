// Consentement RGPD (Google UMP) : formulaire au premier lancement, puis option de confidentialité dans les réglages.
import { isNative, platform, hooks } from './platform.js';
import { loadSave, persist } from '../core/storage.js';

let privacyRequired = false;
let canRequestAds = false;

export const adsAllowed = () => canRequestAds;
export const privacyOptionsRequired = () => privacyRequired || !isNative();

export async function runConsent() {
  const save = loadSave();
  if (!isNative()) {
    // Simulation navigateur : une boîte de dialogue au premier lancement.
    if (!save.consent.done && hooks.consent) {
      await hooks.consent();
      save.consent.done = true;
      persist();
    }
    canRequestAds = true;
    return true;
  }
  try {
    const { AdMob, AdmobConsentStatus } = await import('@capacitor-community/admob');
    let info = await AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: false });
    if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) {
      info = await AdMob.showConsentForm();
    }
    privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    canRequestAds = !!info.canRequestAds;
    if (platform() === 'ios') {
      const st = await AdMob.trackingAuthorizationStatus();
      if (st.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
    }
    save.consent.done = true;
    persist();
  } catch (e) {
    console.warn('[consent]', e);
    canRequestAds = false;
  }
  return canRequestAds;
}

export async function showPrivacyOptions() {
  if (!isNative()) {
    if (hooks.consent) await hooks.consent(true);
    return;
  }
  try {
    const { AdMob } = await import('@capacitor-community/admob');
    await AdMob.showPrivacyOptionsForm();
  } catch (e) {
    console.warn('[privacy]', e);
  }
}
