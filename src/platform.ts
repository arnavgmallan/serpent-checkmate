const memoryStore = new Map<string, string>();
const STORAGE_KEY = 'serpent_checkmate_prefs_v1';

export interface SavedPrefs {
  muted: boolean;
  lightWins: number;
  darkWins: number;
}

const DEFAULT_PREFS: SavedPrefs = {
  muted: false,
  lightWins: 0,
  darkWins: 0,
};

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

function safeLocalSet(key: string, val: string): void {
  memoryStore.set(key, val);
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Sandboxed iframe fallback uses in-memory map
  }
}

export async function loadPrefs(): Promise<SavedPrefs> {
  let raw: string | null = null;
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage && typeof pfStorage.get === 'function') {
    try {
      raw = await Promise.race([
        pfStorage.get(STORAGE_KEY),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 350)),
      ]);
    } catch {
      raw = null;
    }
  } else {
    raw = safeLocalGet(STORAGE_KEY);
  }

  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    return {
      muted: Boolean(parsed.muted),
      lightWins: typeof parsed.lightWins === 'number' ? parsed.lightWins : 0,
      darkWins: typeof parsed.darkWins === 'number' ? parsed.darkWins : 0,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: SavedPrefs): void {
  const serialized = JSON.stringify(prefs);
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage && typeof pfStorage.set === 'function') {
    pfStorage.set(STORAGE_KEY, serialized).catch(() => {
      safeLocalSet(STORAGE_KEY, serialized);
    });
  } else {
    safeLocalSet(STORAGE_KEY, serialized);
  }
}
