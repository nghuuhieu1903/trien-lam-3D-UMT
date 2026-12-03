import { json, route } from '@/lib/server/http.js';
import { listUnityRoomOverrides } from '@/lib/server/unityRooms.js';

export const dynamic = 'force-dynamic';

export const GET = route(async () => json(await listUnityRoomOverrides()));
