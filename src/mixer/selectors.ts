/**
 * Puhtaat funktiot, jotka johtavat mikserin raa'asta tilasta näytettävät listat.
 *
 * Raa'an tilan avaimet ovat 0-pohjaisia (`i.1.name` = kanava 2).
 * Kaikki tämän tiedoston palauttamat numerot ovat 1-pohjaisia,
 * kuten kirjaston julkisissa metodeissa.
 */
import { faderValueToDB } from 'soundcraft-ui-connection';

/** Reittiparametri "Koko monitori" -valinnalle säätönäkymässä. */
export const MASTER_ID = 'koko';

export type MixerState = Readonly<Record<string, number | string>>;

export interface AuxOption {
  /** 1-pohjainen auxin numero (stereoparista ensimmäinen). */
  aux: number;
  stereo: boolean;
  /** Mikserissä asetettu nimi ilman L/R-päätettä, tai tyhjä. */
  name: string;
  /** Esim. "AUX 5-6 - Kalle" tai "AUX 1". */
  label: string;
}

export interface ChannelOption {
  /** 1-pohjainen kanavanumero (stereoparista ensimmäinen). */
  channel: number;
  stereo: boolean;
  name: string;
}

function str(state: MixerState, key: string): string {
  const v = state[key];
  return typeof v === 'string' ? v.trim() : '';
}

function num(state: MixerState, key: string): number | undefined {
  const v = state[key];
  return typeof v === 'number' ? v : undefined;
}

/** Tilasta löytyvät 0-pohjaiset indeksit tyypille (esim. 'i' tai 'a'), järjestyksessä. */
function indicesOf(state: MixerState, type: string): number[] {
  const re = new RegExp(`^${type}\\.(\\d+)\\.name$`);
  const set = new Set<number>();
  for (const key in state) {
    const m = re.exec(key);
    if (m) set.add(Number(m[1]));
  }
  return [...set].sort((a, b) => a - b);
}

/**
 * "GTR L" → "GTR", "KB (R)" → "KB". L/R poistetaan vain erillisenä päätteenä,
 * joten esim. "VOCAL" säilyy ennallaan.
 */
export function stripStereoSuffix(name: string): string {
  const m = /^(.+?)(?:[\s._-]+[LR]|\s*\([LR]\))$/i.exec(name);
  return m ? m[1].trim() : name;
}

interface Group {
  /** 0-pohjainen ensimmäinen indeksi. */
  index: number;
  stereo: boolean;
  name: string;
}

/**
 * Ryhmittelee stereolinkitetyt parit yhdeksi. `stereoIndex` 0 = parin ensimmäinen,
 * 1 = parin toinen (ohitetaan, kuuluu edelliseen), -1 = ei linkitetty.
 */
function groupStereo(state: MixerState, type: string, indices: number[]): Group[] {
  const groups: Group[] = [];
  for (const i of indices) {
    const stereoIndex = num(state, `${type}.${i}.stereoIndex`) ?? -1;
    if (stereoIndex === 1 && (num(state, `${type}.${i - 1}.stereoIndex`) ?? -1) === 0) continue;

    if (stereoIndex === 0) {
      const first = str(state, `${type}.${i}.name`);
      const second = str(state, `${type}.${i + 1}.name`);
      const raw = first || second;
      groups.push({ index: i, stereo: true, name: raw ? stripStereoSuffix(raw) : '' });
    } else {
      groups.push({ index: i, stereo: false, name: str(state, `${type}.${i}.name`) });
    }
  }
  return groups;
}

/** Auxit valintalistaan. Matrix-väyliksi vaihdetut jätetään pois. */
export function selectAuxes(state: MixerState): AuxOption[] {
  const indices = indicesOf(state, 'a').filter((i) => !num(state, `a.${i}.matrix`));
  const groups = groupStereo(state, 'a', indices);
  const anyNamed = groups.some((g) => g.name !== '');
  return groups
    .filter((g) => !anyNamed || g.name !== '')
    .map((g) => {
      const aux = g.index + 1;
      const numbers = g.stereo ? `AUX ${aux}-${aux + 1}` : `AUX ${aux}`;
      return {
        aux,
        stereo: g.stereo,
        name: g.name,
        label: g.name ? `${numbers} - ${g.name}` : numbers,
      };
    });
}

/** Auxin nimi otsikkoon: mikserissä asetettu nimi tai numero. */
export function auxTitle(state: MixerState, aux: number): string {
  const indices = indicesOf(state, 'a');
  const group = groupStereo(state, 'a', indices).find(
    (g) => g.index + 1 === aux || (g.stereo && g.index + 2 === aux),
  );
  if (!group) return `AUX ${aux}`;
  if (group.name) return group.name;
  return group.stereo ? `AUX ${group.index + 1}-${group.index + 2}` : `AUX ${group.index + 1}`;
}

/** Nimetyt tulokanavat mikserin järjestyksessä, stereoparit yhdistettyinä. */
export function selectChannels(state: MixerState): ChannelOption[] {
  return groupStereo(state, 'i', indicesOf(state, 'i'))
    .filter((g) => g.name !== '')
    .map((g) => ({ channel: g.index + 1, stereo: g.stereo, name: g.name }));
}

/** Kanavan nimi säätönäkymän otsikkoon. */
export function channelName(state: MixerState, channel: number): string {
  const found = selectChannels(state).find((c) => c.channel === channel);
  return found?.name ?? `CH ${channel}`;
}

/** Kanavan raaka fader-arvo (0-1) auxissa, tai undefined jos ei tiedossa. */
export function channelAuxLevel(state: MixerState, aux: number, channel: number) {
  return num(state, `i.${channel - 1}.aux.${aux - 1}.value`);
}

/** Auxin kokonaistason raaka fader-arvo (0-1). */
export function auxMasterLevel(state: MixerState, aux: number) {
  return num(state, `a.${aux - 1}.mix`);
}

/** Muotoilee raa'an fader-arvon: "−∞", "−12,0 dB", "+4,0 dB" tai "-" jos ei tiedossa. */
export function formatLevel(value: number | undefined): string {
  if (value === undefined) return '-';
  const db = faderValueToDB(value);
  if (!Number.isFinite(db)) return '−∞';
  const rounded = Math.round(db * 10) / 10;
  const abs = Math.abs(rounded).toFixed(1).replace('.', ',');
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${abs} dB`;
}
