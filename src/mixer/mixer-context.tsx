import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { DEFAULT_ADDRESS, loadSettings, saveAddress, saveAux } from '@/storage/settings';
import { MixerController, type MixerSnapshot } from './mixer-controller';

interface MixerContextValue {
  controller: MixerController;
  /** Asetukset on luettu laitteelta. */
  ready: boolean;
  aux: number | null;
  selectAux: (aux: number) => void;
  changeAddress: (address: string) => void;
}

const MixerContext = createContext<MixerContextValue | null>(null);

export function MixerProvider({ children }: { children: ReactNode }) {
  const [controller] = useState(() => new MixerController(DEFAULT_ADDRESS));
  const [ready, setReady] = useState(false);
  const [aux, setAux] = useState<number | null>(null);

  // Lue asetukset ja yhdistä.
  useEffect(() => {
    let cancelled = false;
    loadSettings().then((settings) => {
      if (cancelled) return;
      setAux(settings.aux);
      controller.setAddress(settings.address);
      controller.start();
      setReady(true);
    });
    return () => {
      cancelled = true;
      controller.stop();
    };
  }, [controller]);

  // Tarkista yhteys, kun sovellus palaa taustalta.
  useEffect(() => {
    let backgroundSince: number | null = null;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') {
        backgroundSince ??= Date.now();
      } else if (next === 'active') {
        const away = backgroundSince === null ? 0 : Date.now() - backgroundSince;
        backgroundSince = null;
        controller.resume(away);
      }
    });
    return () => sub.remove();
  }, [controller]);

  const value: MixerContextValue = {
    controller,
    ready,
    aux,
    selectAux: (next) => {
      setAux(next);
      saveAux(next).catch(() => {});
    },
    changeAddress: (address) => {
      controller.setAddress(address);
      controller.start();
      saveAddress(address).catch(() => {});
    },
  };

  return <MixerContext value={value}>{children}</MixerContext>;
}

export function useMixer(): MixerContextValue {
  const ctx = use(MixerContext);
  if (!ctx) throw new Error('useMixer vaatii MixerProviderin');
  return ctx;
}

/** Yhteyden tila ja mikseriltä saatu tila. Päivittyy reaaliajassa. */
export function useMixerSnapshot(): MixerSnapshot {
  const { controller } = useMixer();
  return useSyncExternalStore(controller.subscribe, controller.getSnapshot);
}
