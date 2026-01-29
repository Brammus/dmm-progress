import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { StorageService, type ChecklistType } from '../services/storage';
import { parseMarkdown } from '../services/parser';
import { mergeChecklist } from '../services/merger';

const storage = new StorageService();

/**
 * Auto-load markdown files from data directory
 */
export async function autoLoadChecklists(): Promise<{
  main: { loaded: boolean; error?: string; merged?: any };
  alt: { loaded: boolean; error?: string; merged?: any };
}> {
  // Look in the project root's data directory (one level up from server)
  const dataDir = path.join(process.cwd(), '..', 'data');
  const mainPath = path.join(dataDir, 'main.md');
  const altPath = path.join(dataDir, 'alt.md');

  const result = {
    main: { loaded: false } as any,
    alt: { loaded: false } as any
  };

  // Try to load main
  try {
    if (existsSync(mainPath)) {
      const content = await readFile(mainPath, 'utf-8');
      const parsed = parseMarkdown(content, 'main.md');
      const existing = await storage.load('main');
      const merged = mergeChecklist(existing, parsed.items, 'main.md');
      await storage.save(merged.newState, 'main');

      result.main = { loaded: true, merged };
    } else {
      result.main = { loaded: false, error: 'main.md not found in data/ directory' };
    }
  } catch (error: any) {
    result.main = { loaded: false, error: error.message };
  }

  // Try to load alt
  try {
    if (existsSync(altPath)) {
      const content = await readFile(altPath, 'utf-8');
      const parsed = parseMarkdown(content, 'alt.md');
      const existing = await storage.load('alt');
      const merged = mergeChecklist(existing, parsed.items, 'alt.md');
      await storage.save(merged.newState, 'alt');

      result.alt = { loaded: true, merged };
    } else {
      result.alt = { loaded: false, error: 'alt.md not found in data/ directory' };
    }
  } catch (error: any) {
    result.alt = { loaded: false, error: error.message };
  }

  return result;
}

/**
 * GET /api/checklist/auto-load - Auto-load from data/main.md and data/alt.md
 */
export async function handleAutoLoad(req: Request): Promise<Response> {
  try {
    const result = await autoLoadChecklists();

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
