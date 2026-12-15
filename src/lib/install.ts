// Install as an app: registers the service worker (offline support) and shows an
// "Install app" overlay plus a header button whenever the browser can install the page.
//
// Chrome, Edge and Android browsers fire `beforeinstallprompt`; the event is held and
// replayed when the user presses Install. Safari on iPhone and iPad has no such event, so
// the overlay explains Share → Add to Home Screen instead. Nothing is shown once the app is
// running installed, or where installing isn't possible (Firefox desktop, for example).

/** Chromium's install prompt event; not in the DOM typings. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallElements {
  /** Header button, shown while installing is possible. */
  button: HTMLButtonElement;
  /** The overlay card. */
  overlay: HTMLElement;
  /** Overlay body text. */
  text: HTMLElement;
  /** Overlay "Install" button; hidden where the browser can't install from a button. */
  accept: HTMLButtonElement;
  /** Overlay "Not now" / close button. */
  dismiss: HTMLButtonElement;
}

export interface InstallStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

const DISMISS_KEY = 'equation-converter:install-dismissed';
/** After "Not now", the overlay stays away this long; the header button stays. */
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
/** Wait before popping the overlay, so it doesn't land on top of the first keystrokes. */
const SHOW_DELAY_MS = 4000;

const PROMPT_TEXT =
  'Open it from your dock, Start menu or home screen in its own window. It works offline too.';
const IOS_TEXT =
  'In Safari, tap the Share button, then Add to Home Screen. It opens in its own window and works offline.';

/** True when the page is already running as an installed app. */
export function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Safari on iPhone or iPad, which installs only through Share → Add to Home Screen. */
function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Other iOS browsers (CriOS, FxiOS, EdgiOS) can't add to the home screen on older iOS.
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/** Register the service worker, then ask it to cache everything this page has loaded. */
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const urls = [
          location.pathname,
          ...performance
            .getEntriesByType('resource')
            .map((e) => e.name)
            .filter((u) => new URL(u).origin === location.origin),
        ];
        reg.active?.postMessage({ type: 'cache-urls', urls });
      })
      .catch(() => {
        // No offline support (private mode, blocked storage): the app still works online.
      });
  });
}

export function setupInstall(els: InstallElements, store: InstallStore): void {
  if (isStandalone()) return;

  let deferred: InstallPromptEvent | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const ios = isIosSafari();

  const snoozed = (): boolean => {
    const at = Number(store.get(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < SNOOZE_MS;
  };

  /** `focus` only when the user asked for it, so an automatic pop-up never steals typing. */
  const open = (focus = false): void => {
    clearTimeout(timer);
    els.text.textContent = deferred ? PROMPT_TEXT : IOS_TEXT;
    els.accept.hidden = !deferred;
    els.dismiss.textContent = deferred ? 'Not now' : 'Got it';
    els.overlay.hidden = false;
    if (focus) (deferred ? els.accept : els.dismiss).focus({ preventScroll: true });
  };

  const close = (snooze: boolean): void => {
    clearTimeout(timer);
    if (els.overlay.hidden) return;
    els.overlay.hidden = true;
    if (snooze) store.set(DISMISS_KEY, String(Date.now()));
  };

  const offer = (): void => {
    els.button.hidden = false;
    if (!snoozed()) timer = setTimeout(() => open(), SHOW_DELAY_MS);
  };

  const done = (): void => {
    deferred = null;
    els.button.hidden = true;
    close(false);
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep the browser's mini-bar away; our overlay replaces it
    const first = !deferred;
    deferred = e as InstallPromptEvent;
    if (first) offer();
  });
  window.addEventListener('appinstalled', done);

  els.button.addEventListener('click', () => {
    if (els.overlay.hidden) open(true);
    else close(false);
  });
  els.dismiss.addEventListener('click', () => close(true));
  els.overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(true);
  });
  els.accept.addEventListener('click', async () => {
    if (!deferred) return;
    const prompt = deferred;
    close(false);
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    // A prompt can only be used once; Chrome fires beforeinstallprompt again if it may re-offer.
    deferred = null;
    if (outcome === 'accepted') {
      done();
    } else {
      els.button.hidden = true;
      store.set(DISMISS_KEY, String(Date.now()));
    }
  });

  if (ios) offer();
}
