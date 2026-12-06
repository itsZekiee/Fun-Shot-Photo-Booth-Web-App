import { json, route } from '@/lib/server/http';
import { listFrameTemplates } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

/** Public catalog of active admin-published frame templates. */
export const GET = route(async () => {
  const templates = await listFrameTemplates(false);
  return json({ templates });
});
