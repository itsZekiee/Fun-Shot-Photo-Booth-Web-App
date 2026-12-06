import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasValidAdminSession, isAdminConfigured, verifyGateKey } from '@/lib/server/adminAuth';
import { AdminLoginGate } from '@/components/admin/AdminLoginGate';
import { AdminPortal } from '@/components/admin/AdminPortal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Studio Vault — Fun Shot',
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Hidden, zero-discoverability Admin Portal route.
 * - Unauthenticated requests without the matching `?key=<ADMIN_ACCESS_KEY>` receive a standard HTTP 404
 *   so unauthorized probes cannot confirm this route exists.
 * - Once signed in, an HttpOnly + SameSite=Strict signed session cookie unlocks the full portal.
 */
export default async function StudioVaultPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  if (!isAdminConfigured()) {
    notFound();
  }

  if (await hasValidAdminSession()) {
    return <AdminPortal />;
  }

  const { key } = await searchParams;
  if (!verifyGateKey(key)) {
    notFound();
  }

  const requiresPasswordHash = Boolean(process.env.ADMIN_PASSWORD_HASH?.trim());
  return <AdminLoginGate gateKey={key!} requiresPasswordHash={requiresPasswordHash} />;
}
