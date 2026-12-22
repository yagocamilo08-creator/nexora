// Serviço de armazenamento local (IndexedDB). O resto da aplicação só conversa com este módulo,
// então trocar por Supabase no futuro significa reescrever apenas este arquivo.
import type { Source } from "../../shared/schemas";
import { backupSchema, SCHEMA_VERSION, type Backup, type Course } from "../domain";
import { mergeActivity } from "../modules/streak";
import { readActivity, writeActivity } from "./activity";

const DB_NAME = "nexora";
const DB_VERSION = 1;
type StoreName = "courses" | "notes" | "sources";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("courses")) db.createObjectStore("courses", { keyPath: "id" });
      if (!db.objectStoreNames.contains("notes")) db.createObjectStore("notes"); // chave = lessonId
      if (!db.objectStoreNames.contains("sources")) db.createObjectStore("sources", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

const wrap = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDb();
  return wrap(fn(db.transaction(store, mode).objectStore(store)));
}

// ---------- Cursos ----------
export const listCourses = async () =>
  ((await tx("courses", "readonly", (s) => s.getAll())) as Course[]).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
export const getCourse = (id: string) =>
  tx("courses", "readonly", (s) => s.get(id)) as Promise<Course | undefined>;
export const saveCourse = (c: Course) => tx("courses", "readwrite", (s) => s.put(c));
export const deleteCourse = (id: string) => tx("courses", "readwrite", (s) => s.delete(id));

// ---------- Caderno ----------
export const getNote = async (lessonId: string) =>
  ((await tx("notes", "readonly", (s) => s.get(lessonId))) as string | undefined) ?? "";
export const saveNote = (lessonId: string, text: string) =>
  tx("notes", "readwrite", (s) => s.put(text, lessonId));

// ---------- Fontes ----------
export const listSources = async () =>
  ((await tx("sources", "readonly", (s) => s.getAll())) as Source[]).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
export const saveSource = (src: Source) => tx("sources", "readwrite", (s) => s.put(src));
export const deleteSource = (id: string) => tx("sources", "readwrite", (s) => s.delete(id));

// ---------- Backup ----------
export async function allNotes(): Promise<Record<string, string>> {
  const db = await openDb();
  const store = db.transaction("notes", "readonly").objectStore("notes");
  const [keys, values] = await Promise.all([wrap(store.getAllKeys()), wrap(store.getAll())]);
  return Object.fromEntries(keys.map((k, i) => [String(k), values[i] as string]));
}

export async function exportBackup(courseIds?: string[]): Promise<Backup> {
  const courses = (await listCourses()).filter((c) => !courseIds || courseIds.includes(c.id));
  const lessonIds = new Set(courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id))));
  const notes = Object.fromEntries(Object.entries(await allNotes()).filter(([k]) => lessonIds.has(k)));
  return {
    app: "nexora", schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), courses, notes,
    ...(!courseIds && { activity: readActivity() }),
  };
}

export type ImportResult = { added: number; updated: number; skipped: number };

/**
 * Importa um backup validado.
 * merge: mantém cursos existentes; em IDs duplicados fica a versão mais recente.
 * replace: apaga todos os cursos e anotações e carrega o backup.
 * Os dias de estudo só mudam se o backup os tiver (o de um curso só, ou antigo, não tem).
 */
export async function importBackup(raw: unknown, mode: "merge" | "replace"): Promise<ImportResult> {
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) throw new Error("Arquivo de backup inválido ou de versão incompatível.");
  const backup = parsed.data;
  const existing = new Map((await listCourses()).map((c) => [c.id, c]));

  const db = await openDb();
  const t = db.transaction(["courses", "notes"], "readwrite");
  const courses = t.objectStore("courses");
  const notes = t.objectStore("notes");
  const result: ImportResult = { added: 0, updated: 0, skipped: 0 };

  if (mode === "replace") {
    courses.clear();
    notes.clear();
    existing.clear();
  }
  for (const c of backup.courses) {
    const old = existing.get(c.id);
    if (!old) result.added++;
    else if (c.updatedAt > old.updatedAt) result.updated++;
    else {
      result.skipped++;
      continue;
    }
    courses.put(c);
  }
  for (const [lessonId, text] of Object.entries(backup.notes)) notes.put(text, lessonId);

  await new Promise<void>((resolve, reject) => {
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
  if (backup.activity) writeActivity(mode === "replace" ? backup.activity : mergeActivity(readActivity(), backup.activity));
  return result;
}

export function downloadJson(data: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // o Safari ainda lê o arquivo logo após o clique
}
