// Achats intégrés via RevenueCat (Starter Pack et Pass VIP). Simulés dans le navigateur.
import { CONFIG } from '../config.js';
import { isNative, platform, hooks } from './platform.js';
import { loadSave, persist } from '../core/storage.js';

let Purchases = null;
let configured = false;
const storeProducts = {};

export const hasVip = () => !!loadSave().iap.vip;
export const hasStarter = () => !!loadSave().iap.starter;

function applyInfo(info) {
  const save = loadSave();
  const act = (info && info.entitlements && info.entitlements.active) || {};
  save.iap.vip = !!act[CONFIG.iap.entitlements.vip] || save.iap.vip;
  save.iap.starter = !!act[CONFIG.iap.entitlements.starter] || save.iap.starter;
  persist();
}

export async function initIap() {
  if (!isNative()) {
    configured = true;
    return;
  }
  const key = platform() === 'ios' ? CONFIG.iap.revenueCatKeyIos : CONFIG.iap.revenueCatKeyAndroid;
  if (!key || key.includes('REPLACE_ME')) {
    console.warn('[iap] clé RevenueCat absente : achats désactivés (voir README)');
    return;
  }
  try {
    ({ Purchases } = await import('@revenuecat/purchases-capacitor'));
    await Purchases.configure({ apiKey: key });
    const { customerInfo } = await Purchases.getCustomerInfo();
    applyInfo(customerInfo);
    await Purchases.addCustomerInfoUpdateListener(applyInfo);
    const res = await Purchases.getProducts({ productIdentifiers: Object.values(CONFIG.iap.products), type: 'NON_SUBSCRIPTION' });
    for (const p of res.products || []) storeProducts[p.identifier] = p;
    configured = true;
  } catch (e) {
    console.warn('[iap] init', e);
  }
}

export const iapAvailable = () => configured;

/** Prix localisé affiché (store en natif, valeur indicative en web). */
export function priceOf(key) {
  const p = storeProducts[CONFIG.iap.products[key]];
  return p ? p.priceString : CONFIG.iap.fallbackPrices[key];
}

/** @returns {Promise<{ok:boolean, cancelled?:boolean, error?:string}>} */
export async function purchase(key) {
  if (!configured) return { ok: false, error: 'unavailable' };
  const save = loadSave();
  if (!isNative()) {
    const yes = window.__autoReward ? true : hooks.purchase ? await hooks.purchase(key) : true;
    if (!yes) return { ok: false, cancelled: true };
    save.iap[key] = true;
    persist();
    return { ok: true };
  }
  try {
    const product = storeProducts[CONFIG.iap.products[key]];
    if (!product) return { ok: false, error: 'product' };
    const res = await Purchases.purchaseStoreProduct({ product });
    applyInfo(res.customerInfo);
    return { ok: !!save.iap[key] };
  } catch (e) {
    if (e && (e.userCancelled || /cancel/i.test(String(e.message)))) return { ok: false, cancelled: true };
    console.warn('[iap] purchase', e);
    return { ok: false, error: String((e && e.message) || e) };
  }
}

export async function restore() {
  if (!isNative()) return { ok: true, found: hasVip() || hasStarter() };
  if (!configured) return { ok: false };
  try {
    const { customerInfo } = await Purchases.restorePurchases();
    applyInfo(customerInfo);
    return { ok: true, found: hasVip() || hasStarter() };
  } catch (e) {
    return { ok: false };
  }
}
