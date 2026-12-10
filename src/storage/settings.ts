import AsyncStorage from '@react-native-async-storage/async-storage';

/** Ui24R:n oman WLANin oletusosoite. */
export const DEFAULT_ADDRESS = '10.10.1.1';

const ADDRESS_KEY = 'mixerAddress';
const AUX_KEY = 'selectedAux';

export interface Settings {
  address: string;
  /** 1-pohjainen aux (stereoparista ensimmäinen), tai null jos ei valittu. */
  aux: number | null;
}

export async function loadSettings(): Promise<Settings> {
  try {
    const [address, aux] = await Promise.all([
      AsyncStorage.getItem(ADDRESS_KEY),
      AsyncStorage.getItem(AUX_KEY),
    ]);
    const auxNumber = aux === null ? NaN : Number(aux);
    return {
      address: address || DEFAULT_ADDRESS,
      aux: Number.isInteger(auxNumber) && auxNumber > 0 ? auxNumber : null,
    };
  } catch {
    return { address: DEFAULT_ADDRESS, aux: null };
  }
}

export async function saveAddress(address: string) {
  await AsyncStorage.setItem(ADDRESS_KEY, address);
}

export async function saveAux(aux: number) {
  await AsyncStorage.setItem(AUX_KEY, String(aux));
}
