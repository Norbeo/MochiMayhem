// État partagé de l'application (évite les dépendances circulaires entre les modules d'interface).
export const app = {
  save: null,
  sprites: null,
  renderer: null,
  input: null,
  game: null,
  mode: 'menu', // menu | run
  paused: false,
  tab: 'home',
  timeScale: 1,
  autoplay: false,
  actions: {}, // startRun, goHome, quitRun… renseignés par main.js
  refresh: {}, // fonctions de rafraîchissement des écrans
};
