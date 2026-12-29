import { route } from '@/lib/server/http.js';
import { serveStudioFile } from '@/lib/server/studioFiles.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (_request, context) => serveStudioFile(['panos', ...(await context.params).path]));
