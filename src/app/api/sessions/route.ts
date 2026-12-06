import { NextRequest } from 'next/server';
import { createSession } from '@/lib/server/booth';
import { json, rateLimit, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Person 1 starts a booth. The one-time host token is returned here and only a hash is stored. */
export const POST = route(async (req: NextRequest) => {
  rateLimit(req, 'create', 20, 60 * 60 * 1000);
  const body = await readJson(req).catch(() => ({}) as Record<string, unknown>);
  return json(
    await createSession({
      frameTemplateId: body.frameTemplateId,
      filterPreset: body.filterPreset,
      frameBgColor: body.frameBgColor,
      customTexts: body.customTexts,
      showDateStamp: body.showDateStamp,
    }),
    201,
  );
});
