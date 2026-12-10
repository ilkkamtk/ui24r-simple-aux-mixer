/**
 * Yhteys mikseriin ja mikserin lähettämä tila.
 *
 * - Jokaista yhteysjaksoa varten luodaan oma SoundcraftUI-instanssi. Kirjasto
 *   yrittää itse uudelleen 2 s välein loputtomasti, kun yhteys katkeaa.
 * - Keskeytys purkaa instanssin kokonaan. Pelkkä `disconnect()` ei riitä:
 *   kesken yhteysyrityksen kutsuttuna kirjasto yrittää silti uudelleen.
 * - Näytettävä tila kootaan vain mikseriltä SAAPUVISTA viesteistä. Kirjaston
 *   oma `store.state$` päivittyy myös lähtevistä komennoista, jolloin näytetty
 *   taso ei olisi mikserin vahvistama.
 *
 * Tiedosto ei riipu Reactista eikä DOMista, joten sen voi testata Nodella.
 */
import { ConnectionStatus, SoundcraftUI } from 'soundcraft-ui-connection';
import type { MixerState } from './selectors';

export type LinkStatus = 'connected' | 'connecting' | 'disconnected';

export interface MixerSnapshot {
  address: string;
  status: LinkStatus;
  /** Käyttäjä on keskeyttänyt yhdistämisen. */
  paused: boolean;
  state: MixerState;
}

// Kirjaston tyypit viittaavat rxjs:ään, jota ei asenneta erikseen
// (kirjasto sisältää sen). Tarvitsemme vain tilaamisen.
interface Unsubscribable {
  unsubscribe(): void;
}
interface Subscribable<T> {
  subscribe(next: (value: T) => void): Unsubscribable;
}

/** Montako ms näkymää päivitetään korkeintaan kerran viestiryöpyn aikana. */
const FLUSH_INTERVAL_MS = 50;

export class MixerController {
  private snapshot: MixerSnapshot;
  private ui: SoundcraftUI | null = null;
  private subscriptions: Unsubscribable[] = [];
  private listeners = new Set<() => void>();
  private pending: Record<string, number | string> = {};
  private hasPending = false;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(address: string) {
    this.snapshot = { address, status: 'disconnected', paused: true, state: {} };
  }

  // --- useSyncExternalStore-rajapinta ---

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  // --- Yhteyden ohjaus ---

  /** Aloittaa yhdistämisen (tai aloittaa alusta, jos yhteys on jo olemassa). */
  start() {
    this.teardown();
    this.update({ paused: false, status: 'connecting' });

    const ui = new SoundcraftUI(this.snapshot.address);
    this.ui = ui;

    const status$ = ui.status$ as unknown as Subscribable<{ type: ConnectionStatus }>;
    const inbound$ = ui.conn.inbound$ as unknown as Subscribable<string>;

    this.subscriptions.push(
      status$.subscribe((event) => {
        if (this.ui !== ui) return;
        this.update({ status: mapStatus(event.type) });
      }),
      inbound$.subscribe((line) => {
        if (this.ui !== ui) return;
        this.receive(line);
      }),
    );

    ui.connect().catch(() => {
      // Virheet näkyvät status$-tapahtumina; kirjasto yrittää uudelleen itse.
    });
  }

  /** Keskeyttää yhdistämisen ja uudelleenyritykset. */
  stop() {
    this.teardown();
    this.update({ paused: true, status: 'disconnected' });
  }

  /** Vaihtaa osoitteen. Vanhan mikserin tila tyhjennetään. */
  setAddress(address: string) {
    const wasPaused = this.snapshot.paused;
    this.teardown();
    this.clearPending();
    this.update({ address, state: {}, status: 'disconnected', paused: true });
    if (!wasPaused) this.start();
  }

  /**
   * Kutsutaan, kun sovellus palaa etualalle. Taustalla ollut WebSocket voi olla
   * kuollut ilman sulkemistapahtumaa, joten yhteys muodostetaan uudelleen,
   * jos se ei ole auki tai sovellus oli taustalla pidempään.
   */
  resume(backgroundMs: number) {
    if (this.snapshot.paused) return;
    if (this.snapshot.status !== 'connected' || backgroundMs > 5000) this.start();
  }

  dispose() {
    this.teardown();
    this.listeners.clear();
  }

  // --- Säätökomennot (1-pohjaiset numerot) ---

  /** Muuttaa kanavan tasoa auxissa. Kirjasto peilaa stereoparit itse. */
  changeChannelLevel(aux: number, channel: number, deltaDB: number) {
    if (!this.ui || this.snapshot.status !== 'connected') return;
    this.ui.aux(aux).input(channel).changeFaderLevelDB(deltaDB);
  }

  /** Muuttaa auxin kokonaistasoa. Kirjasto peilaa stereoauxin itse. */
  changeAuxMasterLevel(aux: number, deltaDB: number) {
    if (!this.ui || this.snapshot.status !== 'connected') return;
    this.ui.master.aux(aux).changeFaderLevelDB(deltaDB);
  }

  // --- Sisäiset ---

  private teardown() {
    const ui = this.ui;
    this.ui = null;
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
    if (!ui) return;
    // Puretaan kirjaston sisäinen socket-tilaus, jotta uudelleenyritykset loppuvat
    // varmasti myös kesken yhteysyrityksen. Ks. tiedoston alun kommentti.
    (ui.conn as unknown as { socketSubscription?: Unsubscribable }).socketSubscription?.unsubscribe();
    ui.disconnect().catch(() => {});
  }

  private receive(line: string) {
    const isNumber = line.startsWith('SETD^');
    if (!isNumber && !line.startsWith('SETS^')) return;
    const sep = line.indexOf('^', 5);
    if (sep === -1) return;
    const key = line.slice(5, sep);
    const raw = line.slice(sep + 1);
    this.pending[key] = isNumber ? Number(raw) : raw;
    this.hasPending = true;
    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => this.flush(), FLUSH_INTERVAL_MS);
    }
  }

  private flush() {
    this.flushTimer = null;
    if (!this.hasPending) return;
    const state = { ...this.snapshot.state, ...this.pending };
    this.pending = {};
    this.hasPending = false;
    this.update({ state });
  }

  private clearPending() {
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = null;
    this.pending = {};
    this.hasPending = false;
  }

  private update(patch: Partial<MixerSnapshot>) {
    const next = { ...this.snapshot, ...patch };
    if (
      next.address === this.snapshot.address &&
      next.status === this.snapshot.status &&
      next.paused === this.snapshot.paused &&
      next.state === this.snapshot.state
    ) {
      return;
    }
    this.snapshot = next;
    this.listeners.forEach((l) => l());
  }
}

function mapStatus(type: ConnectionStatus): LinkStatus {
  switch (type) {
    case ConnectionStatus.Open:
      return 'connected';
    case ConnectionStatus.Opening:
    case ConnectionStatus.Reconnecting:
      return 'connecting';
    default:
      return 'disconnected';
  }
}
