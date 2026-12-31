import type { StateStorage } from "zustand/middleware";

const DB_NAME = "braindrop_sovereign_vault";
const DB_VERSION = 1;
const STORE_NAME = "zustand_kv";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openVaultDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbGetRaw(key: string): Promise<string | null> {
  const db = await openVaultDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(typeof req.result === "string" ? req.result : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSetRaw(key: string, value: string): Promise<boolean> {
  const db = await openVaultDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbRemoveRaw(key: string): Promise<void> {
  const db = await openVaultDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Zustand StateStorage backed by browser IndexedDB (hundreds of MB capacity)
 * with transparent one-time migration from legacy localStorage keys and
 * automatic fallback if IndexedDB is restricted in strict private windows.
 */
export const vaultIndexedDBStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === "undefined") return null;

    const fromIdb = await idbGetRaw(name);
    if (fromIdb !== null) {
      return fromIdb;
    }

    // Transparently migrate existing localStorage data to IndexedDB on first load
    try {
      const legacy = window.localStorage.getItem(name);
      if (legacy !== null) {
        const saved = await idbSetRaw(name, legacy);
        if (saved) {
          window.localStorage.removeItem(name);
        }
        return legacy;
      }
    } catch {
      // Ignore restricted storage errors
    }

    return null;
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (typeof window === "undefined") return;

    const saved = await idbSetRaw(name, value);
    if (!saved) {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Quota or private-mode restriction
      }
    }
  },

  removeItem: async (name: string): Promise<void> => {
    if (typeof window === "undefined") return;
    await idbRemoveRaw(name);
    try {
      window.localStorage.removeItem(name);
    } catch {}
  },
};
