import {
  getChecklist,
  updateItem,
  updateSubItem,
  importMarkdown,
  getProgress,
  serveImage
} from './handlers';
import { handleAutoLoad } from './auto-loader';

/**
 * Simple router for handling API requests
 */
export async function handleRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname;
  const method = req.method;

  // GET /api/checklist
  if (method === 'GET' && pathname === '/api/checklist') {
    return getChecklist(req);
  }

  // GET /api/checklist/progress
  if (method === 'GET' && pathname === '/api/checklist/progress') {
    return getProgress(req);
  }

  // GET /api/checklist/auto-load
  if (method === 'GET' && pathname === '/api/checklist/auto-load') {
    return handleAutoLoad(req);
  }

  // PATCH /api/checklist/items/:itemId
  const itemMatch = pathname.match(/^\/api\/checklist\/items\/([^\/]+)$/);
  if (method === 'PATCH' && itemMatch) {
    const itemId = itemMatch[1];
    return updateItem(req, itemId);
  }

  // PATCH /api/checklist/items/:itemId/subitems/:subItemId
  const subItemMatch = pathname.match(/^\/api\/checklist\/items\/([^\/]+)\/subitems\/([^\/]+)$/);
  if (method === 'PATCH' && subItemMatch) {
    const itemId = subItemMatch[1];
    const subItemId = subItemMatch[2];
    return updateSubItem(req, itemId, subItemId);
  }

  // POST /api/checklist/import
  if (method === 'POST' && pathname === '/api/checklist/import') {
    return importMarkdown(req);
  }

  // GET /api/images/:filename
  const imageMatch = pathname.match(/^\/api\/images\/(.+)$/);
  if (method === 'GET' && imageMatch) {
    const filename = imageMatch[1];
    return serveImage(req, filename);
  }

  // 404 for unknown routes
  return new Response('Not Found', { status: 404 });
}
