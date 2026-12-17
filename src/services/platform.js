// Détection de plateforme (Capacitor sur mobile, navigateur sinon) + points d'accroche UI pour les simulations web.
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => (isNative() ? Capacitor.getPlatform() : 'web');

/** Crochets fournis par l'UI pour simuler consentement, pubs et achats dans le navigateur. */
export const hooks = { consent: null, ad: null, purchase: null, toast: null };
