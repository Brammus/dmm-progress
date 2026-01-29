import { StorageService, type ChecklistType } from '../services/storage';
import { parseMarkdown } from '../services/parser';
import { mergeChecklist } from '../services/merger';
import type { ItemId } from '@dmm/shared/types';
import { readFile } from 'fs/promises';
import path from 'path';

const storage = new StorageService();

function getChecklistType(url: URL): ChecklistType {
  const type = url.searchParams.get('type');
  return type === 'alt' ? 'alt' : 'main';
}

/**
 * GET /api/checklist?type=main|alt - Get current checklist state
 */
export async function getChecklist(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const type = getChecklistType(url);
    const state = await storage.load(type);

    if (!state) {
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify(state), {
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

/**
 * PATCH /api/checklist/items/:itemId?type=main|alt - Update item checked status
 */
export async function updateItem(req: Request, itemId: ItemId): Promise<Response> {
  try {
    const url = new URL(req.url);
    const type = getChecklistType(url);
    const body = await req.json();
    const { checked } = body;

    if (typeof checked !== 'boolean') {
      return new Response(JSON.stringify({ error: 'checked must be a boolean' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const updatedItem = await storage.updateItem(itemId, checked, type);

    return new Response(JSON.stringify(updatedItem), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * PATCH /api/checklist/items/:itemId/subitems/:subItemId?type=main|alt - Update sub-item checked status
 */
export async function updateSubItem(
  req: Request,
  itemId: ItemId,
  subItemId: ItemId
): Promise<Response> {
  try {
    const url = new URL(req.url);
    const type = getChecklistType(url);
    const body = await req.json();
    const { checked } = body;

    if (typeof checked !== 'boolean') {
      return new Response(JSON.stringify({ error: 'checked must be a boolean' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const updatedSubItem = await storage.updateSubItem(itemId, subItemId, checked, type);

    return new Response(JSON.stringify(updatedSubItem), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * POST /api/checklist/import - Import markdown file
 * Automatically detects if filename contains 'alt' to determine type
 */
export async function importMarkdown(req: Request): Promise<Response> {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return new Response(JSON.stringify({ error: 'No file provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Read file content
    const mdContent = await file.text();
    const fileName = file.name;

    // Detect if this is an alt account file
    const type: ChecklistType = fileName.toLowerCase().includes('alt') ? 'alt' : 'main';

    // Parse markdown
    const parseResult = parseMarkdown(mdContent, fileName);

    // Load existing state
    const existingState = await storage.load(type);

    // Merge with existing state
    const mergeResult = mergeChecklist(existingState, parseResult.items, fileName);

    // Save new state
    await storage.save(mergeResult.newState, type);

    return new Response(JSON.stringify({ ...mergeResult, type }), {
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

/**
 * GET /api/checklist/progress?type=main|alt - Get progress statistics
 */
export async function getProgress(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const type = getChecklistType(url);
    const progress = await storage.getProgress(type);

    return new Response(JSON.stringify(progress), {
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

/**
 * GET /api/images/:filename - Serve image files
 */
export async function serveImage(req: Request, filename: string): Promise<Response> {
  try {
    const imagesDir = path.join(process.cwd(), 'data', 'uploads', 'images');
    const filePath = path.join(imagesDir, filename);

    // Security: prevent directory traversal
    if (!filePath.startsWith(imagesDir)) {
      return new Response('Forbidden', { status: 403 });
    }

    const imageData = await readFile(filePath);

    // Determine content type from extension
    const ext = path.extname(filename).toLowerCase();
    const contentType = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml'
    }[ext] || 'application/octet-stream';

    return new Response(imageData, {
      status: 200,
      headers: { 'Content-Type': contentType }
    });
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return new Response('Image not found', { status: 404 });
    }
    return new Response('Internal server error', { status: 500 });
  }
}
