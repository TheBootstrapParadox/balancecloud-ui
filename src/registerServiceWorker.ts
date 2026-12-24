/**
 * The path and scope are those of earlier releases, so an installed app finds the
 * new worker as an update of the one it already has.
 */
export default function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Error during service worker registration:', error);
    });
  });
}
