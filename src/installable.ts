/**
 * Registers the service worker (public/sw.js). Together with manifest.webmanifest, this is what makes
 * Chrome on Android install the site as a proper app, opening full screen with no browser bar.
 * The desktop app doesn't need it, and a page opened from a file can't have one.
 */
export function registerServiceWorker() {
  if ("__TAURI_INTERNALS__" in window || !("serviceWorker" in navigator) || !window.isSecureContext) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch((err) => {
      console.warn("Service worker didn't register:", err);
    });
  });
}
