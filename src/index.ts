import { registerSW } from 'virtual:pwa-register';
import type { UserPetProfile } from './types';
import { MiauAppUI } from './ui/MiauAppUI';
import type { XRRuntimeHandle } from './xr/xrRuntime';

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Falha ao registrar Service Worker PWA:', error);
    },
  });
} else if ('serviceWorker' in navigator) {
  void navigator.serviceWorker
    .getRegistrations()
    .then(async (regs) => {
      await Promise.all(
        regs
          .filter((r) => !r.active?.scriptURL?.endsWith('/miau-push-sw.js'))
          .map((r) => r.unregister())
      );
      await navigator.serviceWorker.register('/miau-push-sw.js', { scope: '/' });
    })
    .catch(() => {});
}

document.addEventListener('DOMContentLoaded', () => {
  const appRoot = document.getElementById('app') || document.body;

  let ui: MiauAppUI;
  let xrHandle: XRRuntimeHandle | null = null;
  let xrBootPromise: Promise<XRRuntimeHandle> | null = null;
  let lastSynced: {
    stats: UserPetProfile['stats'];
    equipped: UserPetProfile['equipped'];
    speech: string;
    isSleeping?: boolean;
    petName?: string;
  } | null = null;

  const ensureXRRuntime = async (): Promise<XRRuntimeHandle> => {
    if (xrHandle) return xrHandle;
    if (!xrBootPromise) {
      xrBootPromise = import('./xr/xrRuntime')
        .then(({ bootXRRuntime }) =>
          bootXRRuntime({
            onPet: () => ui.handlePetInteraction(),
            onFeed: () => ui.handleQuickFeed(),
            onClean: () => ui.handleQuickClean(),
            onPlay: (source) => ui.handleQuickPlay(source),
            onMeow: () => ui.handleMeowInteraction(),
            onToggleSleep: () => ui.handleToggleSleepFromXR(),
          })
        )
        .then((handle) => {
          xrHandle = handle;
          if (lastSynced) {
            handle.syncState(
              lastSynced.stats,
              lastSynced.equipped,
              lastSynced.speech,
              lastSynced.isSleeping,
              lastSynced.petName
            );
          }
          return handle;
        })
        .catch((err) => {
          xrBootPromise = null;
          throw err;
        });
    }
    return xrBootPromise;
  };

  ui = new MiauAppUI(appRoot, {
    syncState: (stats, equipped, speech, isSleeping, petName) => {
      lastSynced = { stats, equipped, speech, isSleeping, petName };
      xrHandle?.syncState(stats, equipped, speech, isSleeping, petName);
    },
    triggerBounce: () => {
      xrHandle?.triggerBounce();
    },
    enterXRMode: () => {
      void ensureXRRuntime()
        .then((handle) => handle.enterXRMode())
        .catch((err) => {
          console.error('Erro ao iniciar Sala 3D/XR:', err);
          ui.notifyStatus('Não foi possível abrir a Sala 3D agora. Tente novamente.');
        });
    },
  });
});
