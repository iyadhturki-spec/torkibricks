/**
 * Browser version only: lets the game be added to the home screen and played without internet.
 * Skipped inside an embedded preview (an iframe), where a page cannot install anything.
 */
export function setUpInstall(): void {
  try {
    if (typeof document === 'undefined' || typeof window === 'undefined' || window.top !== window) return;
    // The folder the app is served from, read from its own script tag, so it also works under a sub-path.
    const script = Array.from(document.scripts).find((s) => s.src.includes('/_expo/'));
    const base = script ? script.src.slice(0, script.src.indexOf('/_expo/') + 1) : new URL('./', window.location.href).href;
    const add = (tag: string, attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      document.head.appendChild(el);
    };
    add('link', { rel: 'manifest', href: `${base}manifest.json` });
    add('link', { rel: 'apple-touch-icon', href: `${base}apple-touch-icon.png` });
    add('meta', { name: 'theme-color', content: '#FFF7E8' });
    add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      void navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => undefined);
    }
  } catch {
    // Installing is a bonus; the game works in the browser tab either way.
  }
}
