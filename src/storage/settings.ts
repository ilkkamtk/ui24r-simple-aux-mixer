/** Ui24R:n oman WLANin oletusosoite. */
export const DEFAULT_ADDRESS = '10.10.1.1'

const ADDRESS_KEY = 'monitorimikseri.address'
const AUX_KEY = 'monitorimikseri.aux'

export interface Settings {
  address: string
  /** 1-pohjainen aux (stereoparista ensimmäinen), tai null jos ei valittu. */
  aux: number | null
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Yksityinen selaus tms. Asetus on voimassa vain tämän käyttökerran.
  }
}

export function loadSettings(): Settings {
  const aux = Number(read(AUX_KEY))
  return {
    address: read(ADDRESS_KEY) || DEFAULT_ADDRESS,
    aux: Number.isInteger(aux) && aux > 0 ? aux : null,
  }
}

export function saveAddress(address: string) {
  write(ADDRESS_KEY, address)
}

export function saveAux(aux: number) {
  write(AUX_KEY, String(aux))
}
