/* ============================================================
   CACHE — o mesmo envelope em localStorage para qualquer lista
   Portado de readCache/writeCache/cacheAge de js_global.js e
   js_api.js: guarda {savedAt, items} e sabe ler o formato antigo
   (a lista pura, sem data).
   ============================================================ */

export interface CacheEnvelope<T> {
  savedAt: number;
  items: T;
}

export interface LocalCacheOptions {
  key: string;
  /** true quando a versão anterior do app gravava a lista sem envelope. */
  legacyArray?: boolean;
}

/** Envelope `{savedAt, items}` em localStorage. Nunca lança: storage cheio ou
 *  bloqueado só significa "sem cache". */
export class LocalCache<T> {
  private readonly key: string;
  private readonly legacyArray: boolean;

  constructor(options: LocalCacheOptions) {
    this.key = options.key;
    this.legacyArray = options.legacyArray ?? false;
  }

  read(): CacheEnvelope<T> | null {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (this.legacyArray && Array.isArray(parsed)) return { savedAt: 0, items: parsed as T };
      if (parsed && typeof parsed === 'object') {
        const c = parsed as Partial<CacheEnvelope<T>>;
        if (typeof c.savedAt === 'number' && 'items' in c) return c as CacheEnvelope<T>;
      }
      return null;
    } catch {
      return null;
    }
  }

  write(items: T): void {
    try {
      const envelope: CacheEnvelope<T> = { savedAt: Date.now(), items };
      localStorage.setItem(this.key, JSON.stringify(envelope));
    } catch {
      /* sem espaço / modo privado: segue sem cache */
    }
  }

  /** Idade do cache em ms; Infinity quando ainda não guardamos nada. */
  age(): number {
    const c = this.read();
    return c && c.savedAt ? Date.now() - c.savedAt : Infinity;
  }

  clear(): void {
    try {
      localStorage.removeItem(this.key);
    } catch {
      /* ignora */
    }
  }
}
