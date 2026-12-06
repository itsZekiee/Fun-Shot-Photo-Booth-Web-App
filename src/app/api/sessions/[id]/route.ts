import { NextRequest } from 'next/server';
import { authP1, hostView, updateSettings, getSessionById, type SettingsPatch } from '@/lib/server/booth';
import { json, p1Token, readJson, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  return json(await hostView(await authP1(id, p1Token(req))));
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const s = await authP1(id, p1Token(req));
  await updateSettings(s, await readJson<SettingsPatch>(req));
  return json(await hostView(await getSessionById(id)));
});
