import { canvasSize } from "./container";
import type { SavedLayers, Step } from "./npch";

/** 描いてから保存するまでの時間（ミリ秒） */
const DELAY = 3000;
/** 保存を残す期間（ミリ秒） */
const LIFETIME = 7 * 24 * 60 * 60 * 1000;
/** 保存する値の形を変えたら、番号を上げる */
const DATABASE = "shi-painter-neo-1";
const STORE = "drafts";

/** 描いた手数と、描画画面を開いていた時間（ミリ秒） */
export interface Work {
  count: number;
  time: number;
}

/** 保存した描きかけの絵 */
export interface Draft {
  savedAt: number;
  content: SavedLayers;
  work?: Work;
}

export interface Autosave {
  /** 絵かレイヤーが変わったことを伝える */
  touch(): void;
  /** ページを移る前に、投稿していない絵を保存する */
  flush(): Promise<void>;
  /** 投稿できた絵の保存を消す */
  discard(): Promise<void>;
}

/** 保存を開き、`run` の要求が書き込まれるまで待って結果を返す */
async function access<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE).createIndex("savedAt", "savedAt");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** どの絵の保存かを表すキー。URL の ? から後ろは毎回変わることがあるので見ない。 */
export function draftKey(config: Record<string, string>): string {
  const { width, height } = canvasSize(config);
  const sources = ["pch_file", "image_canvas"].map((name) => config[name]?.trim().replace(/\?.*/, "") ?? "");
  return JSON.stringify([location.pathname, width, height, ...sources]);
}

/** `key` の保存を読み、期限を過ぎた保存を消す */
export async function loadDraft(key: string): Promise<Draft | undefined> {
  const draft = await access("readwrite", (store) => {
    const expired = store.index("savedAt").openKeyCursor(IDBKeyRange.upperBound(Date.now() - LIFETIME));
    expired.onsuccess = () => {
      if (!expired.result) return;
      store.delete(expired.result.primaryKey);
      expired.result.continue();
    };
    return store.get(key) as IDBRequest<Draft | undefined>;
  });
  return draft && draft.savedAt > Date.now() - LIFETIME ? draft : undefined;
}

/** 圧縮の終わっていない画素を待ち、保存できる値にする */
async function settle(content: SavedLayers): Promise<SavedLayers> {
  if (!content.animation) return content;
  const animation = await Promise.all(content.animation.map(async (step): Promise<Step> => step.type !== "paint" ? step : {
    ...step,
    patches: await Promise.all(step.patches.map(async (patch) => ({ ...patch, pixels: await patch.pixels }))),
  }));
  return { ...content, animation };
}

/**
 * 変わってから少し後と、ページが隠れたときに `snapshot` の絵と `work` を `key` に保存する。
 * 保存できていないか、`confirmAlways` で投稿していない絵があれば、ページを離れる前に確認する。
 */
export function createAutosave(
  key: string,
  snapshot: () => SavedLayers,
  work: () => Work,
  isDrawing: () => boolean,
  confirmAlways: boolean,
): Autosave {
  /** 投稿していない変更がある */
  let changed = false;
  /** 保存していない変更がある */
  let dirty = false;
  let saving: Promise<void> | undefined;
  let timer: number | undefined;

  const save = () => {
    if (!dirty) return;
    // 線の途中では手順と画素が食い違う
    if (saving || isDrawing()) return schedule();
    clearTimeout(timer);
    timer = undefined;
    dirty = false;
    const draft = { savedAt: Date.now(), work: work() };
    saving = settle(snapshot())
      .then((content) => access("readwrite", (store) => store.put({ ...draft, content } satisfies Draft, key)))
      .then(() => {}, () => { dirty = true; })
      .finally(() => { saving = undefined; });
  };
  const schedule = () => {
    timer ??= window.setTimeout(() => {
      timer = undefined;
      save();
    }, DELAY);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
  });
  window.addEventListener("beforeunload", (event) => {
    if (dirty || saving || (confirmAlways && changed)) event.preventDefault();
  });

  return {
    touch() {
      changed = dirty = true;
      schedule();
    },
    async flush() {
      await saving;
      dirty = changed;
      save();
      await saving;
    },
    async discard() {
      clearTimeout(timer);
      timer = undefined;
      await saving;
      changed = dirty = false;
      await access("readwrite", (store) => store.delete(key)).catch(() => {});
    },
  };
}
