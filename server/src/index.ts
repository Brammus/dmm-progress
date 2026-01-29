import { serve } from 'bun';
import { handleRequest } from './api/routes';

const PORT = process.env.PORT || 7373;

const server = serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // CORS headers for local development
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // Route API requests
    if (url.pathname.startsWith('/api/')) {
      const response = await handleRequest(req);

      // Add CORS headers to response
      Object.entries(corsHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });

      return response;
    }

    // Default response for non-API routes
    return new Response('DMM Checklist API Server', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
        ...corsHeaders
      }
    });
  },
});

console.log(`Server running on http://localhost:${PORT}`);
console.log(`API endpoints:`);
console.log(`  GET    /api/checklist`);
console.log(`  PATCH  /api/checklist/items/:itemId`);
console.log(`  PATCH  /api/checklist/items/:itemId/subitems/:subItemId`);
console.log(`  POST   /api/checklist/import`);
console.log(`  GET    /api/checklist/progress`);
console.log(`  GET    /api/images/:filename`);
