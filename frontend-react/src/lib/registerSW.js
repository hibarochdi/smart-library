export function registerServiceWorker() {
  // On n'enregistre le service worker qu'en production (npm run build + preview/déploiement).
  // En dev (npm run dev), il causerait un cache de l'ancien code par le navigateur.
  if (!import.meta.env.PROD) return;
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("Échec d'enregistrement du service worker :", err);
      });
    });
  }
}
