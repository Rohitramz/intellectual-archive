import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Article, Resource } from './types';

export interface LocalArchiveStore {
  articles: Article[];
  resources: Resource[];
}

const STORE_DIR = path.join(process.cwd(), '.archive-demo');
const STORE_FILE = path.join(STORE_DIR, 'archive.json');
const EMPTY_STORE: LocalArchiveStore = { articles: [], resources: [] };

export async function readLocalArchive(): Promise<LocalArchiveStore> {
  try {
    const text = await readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(text) as Partial<LocalArchiveStore>;
    return {
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      resources: Array.isArray(parsed.resources) ? parsed.resources : [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return EMPTY_STORE;
    throw error;
  }
}

export async function writeLocalArchive(store: LocalArchiveStore) {
  await mkdir(STORE_DIR, { recursive: true });
  const temporary = `${STORE_FILE}.tmp`;
  await writeFile(temporary, JSON.stringify(store, null, 2), 'utf8');
  await rename(temporary, STORE_FILE);
}
