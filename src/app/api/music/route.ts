import { listMusic } from '@/lib/server/booth';
import { json, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () => json({ tracks: await listMusic() }));
