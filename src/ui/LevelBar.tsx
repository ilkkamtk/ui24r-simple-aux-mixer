import { faderValueToDB } from 'soundcraft-ui-connection'

/** Laatikoiden määrä palkissa. */
const SEGMENTS = 16

/** Taso, jossa palkki on kokonaan punainen. Punertuminen alkaa 0 dB:stä. */
const FULL_RED_DB = 10

type Rgb = readonly [number, number, number]

// Täytettyjen laatikoiden väri vaalenee vasemmalta oikealle. Punaiset sävyt ovat
// yhtä vaaleita ja himmeitä kuin vihreät, joten palkin kirkkausporras säilyy.
const GREEN_DARK: Rgb = [0x1f, 0x5a, 0x30]
const GREEN_LIGHT: Rgb = [0x8d, 0xe3, 0x9f]
const RED_DARK: Rgb = [0x5a, 0x1f, 0x26]
const RED_LIGHT: Rgb = [0xe3, 0x8d, 0x95]

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const lerp = (x: number, y: number) => x + (y - x) * t
  return [lerp(a[0], b[0]), lerp(a[1], b[1]), lerp(a[2], b[2])]
}

function css([r, g, b]: Rgb): string {
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`
}

/** Punaisuus 0–1: 0 dB:iin asti 0, +10 dB:ssä 1. */
function redness(value: number | undefined): number {
  if (value === undefined) return 0
  const db = faderValueToDB(value)
  return Math.min(Math.max(db / FULL_RED_DB, 0), 1)
}

/**
 * Sekoittaa vihreän ja punaisen OKLCH-avaruudessa: sävy kulkee meripihkan kautta
 * eikä samene harmaaksi kuten RGB-sekoituksessa.
 */
function blend(green: Rgb, red: Rgb, amount: number): string {
  if (amount <= 0) return css(green)
  if (amount >= 1) return css(red)
  return `color-mix(in oklch shorter hue, ${css(green)}, ${css(red)} ${(amount * 100).toFixed(1)}%)`
}

function segmentColor(index: number, red: number): string {
  const t = index / (SEGMENTS - 1)
  return blend(mix(GREEN_DARK, GREEN_LIGHT, t), mix(RED_DARK, RED_LIGHT, t), red)
}

interface LevelBarProps {
  /** Mikserin raaka fader-arvo 0–1, tai undefined jos ei tiedossa. */
  value: number | undefined
  /** Taso tekstinä ruudunlukijalle, esim. "−12,0 dB". */
  valueText: string
  /** Pieni palkki kanavalistan napeissa. Ruudunlukija ohittaa sen, koska napin nimessä on jo taso. */
  small?: boolean
}

/**
 * Tason näyttö laatikkopalkkina. Palkki seuraa faderin asentoa (raaka arvo 0–1),
 * joten täyttö vastaa mikserin oman liukusäätimen asentoa. Viimeinen osittain
 * täytetty laatikko täyttyy suhteessa. Yli 0 dB:n tasoilla palkki punertuu.
 */
export function LevelBar({ value, valueText, small }: LevelBarProps) {
  const fill = value === undefined ? 0 : Math.min(Math.max(value, 0), 1) * SEGMENTS
  const red = redness(value)
  const borderColor = blend(GREEN_DARK, RED_DARK, red)

  return (
    <div
      className={small ? 'level-bar level-bar-small' : 'level-bar'}
      {...(small
        ? { 'aria-hidden': true }
        : {
            role: 'meter',
            'aria-label': 'Taso',
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': Math.round((value ?? 0) * 100),
            'aria-valuetext': valueText,
          })}>
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const amount = Math.min(Math.max(fill - i, 0), 1)
        const color = segmentColor(i, red)
        const background =
          amount >= 1
            ? color
            : amount > 0
              ? `linear-gradient(to right, ${color} ${amount * 100}%, transparent ${amount * 100}%)`
              : 'transparent'
        const full = amount >= 1
        return (
          <span
            key={i}
            className="segment"
            style={{ background, borderColor: full ? 'transparent' : borderColor }}
          />
        )
      })}
    </div>
  )
}
