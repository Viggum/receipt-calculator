/**
 * Registers an app's own service worker (scope = the app's directory, PR-03)
 * and shows its status. A new version is detected automatically but taken
 * into use only when the user presses the update button. An optional check
 * button looks for a new version at once.
 */

export interface ServiceWorkerUi {
  /** Directory of the app below the site base, e.g. "receipt-lab/". */
  appDir: string;
  /** Receives a one-line status text. */
  status: HTMLElement;
  /** Hidden until a new version is waiting. */
  updateButton: HTMLButtonElement;
  /** Optional: checks for a new version when pressed; hidden without a service worker. */
  checkButton?: HTMLButtonElement;
}

export function setupServiceWorker({ appDir, status, updateButton, checkButton }: ServiceWorkerUi): void {
  updateButton.hidden = true;
  if (checkButton) checkButton.hidden = true;

  if (!('serviceWorker' in navigator)) {
    status.textContent = 'Service worker ei ole tuettu tässä selaimessa.';
    return;
  }
  if (import.meta.env.DEV) {
    status.textContent = 'Service worker ei ole käytössä kehityspalvelimella (kokeile: npm run build && npm run preview).';
    return;
  }

  const scope = `${import.meta.env.BASE_URL}${appDir}`;
  const container = navigator.serviceWorker;

  container.addEventListener('message', (event: MessageEvent) => {
    const data: unknown = event.data;
    if (isVersionMessage(data)) status.textContent = `Service worker aktiivinen · ${data.appId} versio ${data.version}`;
  });

  // Reload once the user-approved new version has taken control.
  let reloading = false;
  container.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  const offerUpdate = (worker: ServiceWorker): void => {
    updateButton.hidden = false;
    updateButton.onclick = () => {
      updateButton.disabled = true;
      worker.postMessage({ type: 'SKIP_WAITING' });
    };
  };

  const offerWhenInstalled = (worker: ServiceWorker | null): void => {
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && container.controller) offerUpdate(worker);
    });
  };

  container
    .register(`${scope}sw.js`, { scope })
    .then((registration) => {
      if (registration.waiting && container.controller) offerUpdate(registration.waiting);
      // The browser may have found the new version before this page began to listen.
      offerWhenInstalled(registration.installing);
      registration.addEventListener('updatefound', () => offerWhenInstalled(registration.installing));
      // A home-screen app is rarely reloaded: check for updates when it comes to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
      });
      if (checkButton) {
        checkButton.hidden = false;
        checkButton.onclick = () => {
          checkButton.disabled = true;
          status.textContent = 'Tarkistetaan päivityksiä…';
          registration
            .update()
            .then(
              () => {
                // A found version installs first; the update button appears when it is ready.
                status.textContent =
                  registration.waiting !== null || registration.installing !== null
                    ? 'Uusi versio löytyi. Kun se on ladattu, tähän tulee päivityspainike.'
                    : 'Käytössä on uusin versio.';
              },
              () => {
                status.textContent = 'Päivitysten tarkistus epäonnistui. Onko verkkoyhteys päällä?';
              },
            )
            .finally(() => {
              checkButton.disabled = false;
            });
        };
      }
      return container.ready;
    })
    .then((registration) => {
      status.textContent = 'Service worker rekisteröity.';
      registration.active?.postMessage({ type: 'GET_VERSION' });
    })
    .catch((error: unknown) => {
      status.textContent = `Service workerin rekisteröinti epäonnistui: ${String(error)}`;
    });
}

interface VersionMessage {
  type: 'VERSION';
  appId: string;
  version: string;
}

function isVersionMessage(data: unknown): data is VersionMessage {
  if (typeof data !== 'object' || data === null) return false;
  const message = data as Record<string, unknown>;
  return message.type === 'VERSION' && typeof message.appId === 'string' && typeof message.version === 'string';
}
