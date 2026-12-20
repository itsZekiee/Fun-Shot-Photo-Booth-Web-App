// End-to-end verification of Fun Shot:
// - Editorial landing page, footer attribution ("created by codewithzeke"), COOP/COEP, zero commercial CTAs
// - State machine: DRAFT_P1_SHOOTING -> READY_TO_SHARE -> P2_IN_PROGRESS -> COMPLETED
// - 403 Forbidden gate while DRAFT_P1_SHOOTING
// - Custom PNG frame upload + frameBgColor + typography config synced to Person 2
// - Automated Person 2 invite email (409 while draft, 200 once unlocked)
// - Automated Person 1 post-feedback thank-you email + opt-out / opt-in gallery publishing
// - Cascading permanent deletion & cleanup cron

const BASE = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/$/, '');
const DRAFT_SLUG = process.argv[3] || '';

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  let body = opts.body;
  if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  }
  if (opts.token) headers['x-p1-token'] = opts.token;
  const res = await fetch(`${BASE}${path}`, { ...opts, headers, body });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

// Minimal valid 1x1 JPEG and 1x1 transparent PNG
const TINY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

async function uploadSlot(presignPath, registerPath, rowIndex, token) {
  const pre = await req(presignPath, {
    method: 'POST',
    token,
    json: { rowIndex, contentType: 'image/jpeg' },
  });
  assert(pre.status === 200, `presign ${presignPath} row ${rowIndex}: got ${pre.status} ${JSON.stringify(pre.data)}`);
  const putRes = await fetch(`${BASE}${pre.data.uploadUrl}`, {
    method: pre.data.method,
    headers: pre.data.headers,
    body: TINY_JPEG,
  });
  assert(putRes.ok, `storage PUT row ${rowIndex}: ${putRes.status}`);
  const reg = await req(registerPath, {
    method: 'POST',
    token,
    json: { rowIndex, key: pre.data.key },
  });
  assert(reg.status === 200, `register ${registerPath} row ${rowIndex}: got ${reg.status}`);
}

async function main() {
  console.log(`Testing Fun Shot at ${BASE}...`);

  // 1. Landing page, COOP/COEP headers, attribution, and absence of commercial CTAs
  const home = await req('/');
  assert(home.status === 200, `GET / failed: ${home.status}`);
  assert(home.headers.get('cross-origin-opener-policy') === 'same-origin', 'Missing COOP: same-origin');
  assert(home.headers.get('cross-origin-embedder-policy') === 'credentialless', 'Missing COEP: credentialless');
  assert(typeof home.data === 'string' && home.data.includes('Capture Your Story'), 'Editorial hero headline missing');
  assert(home.data.includes('created by codewithzeke'), 'Footer attribution missing');
  for (const forbidden of ['pricing', 'book now', 'checkout', 'rental']) {
    assert(!home.data.toLowerCase().includes(forbidden), `Forbidden commercial term found on /: ${forbidden}`);
  }
  console.log('✓ Landing page renders editorial hero, footer credit, COOP/COEP headers & zero commercial CTAs');

  // 2. Music tracks seeded
  const music = await req('/api/music');
  assert(music.status === 200 && music.data.tracks.length >= 4, 'Expected at least 4 seeded music tracks');
  const firstTrack = music.data.tracks[0];
  console.log(`✓ Music catalog returned ${music.data.tracks.length} tracks`);

  // 3. Create session with custom typography & bg color
  const created = await req('/api/sessions', {
    method: 'POST',
    json: {
      frameTemplateId: 'custom_upload',
      frameBgColor: '#231F20',
      customTexts: {
        header: 'ZEKE & FRENNY',
        footer: 'miles apart',
        fontFamily: 'Pacifico',
        fontSize: 44,
        textColor: '#FAF8F5',
        align: 'center',
      },
    },
  });
  assert(created.status === 201, `POST /api/sessions: ${created.status}`);
  const { sessionId, p1Token } = created.data;
  assert(sessionId && p1Token, 'sessionId and p1Token required');

  // 4. Upload custom transparent PNG overlay via presigned URL
  const cfPre = await req(`/api/sessions/${sessionId}/custom-frame/presign`, {
    method: 'POST',
    token: p1Token,
    json: { contentType: 'image/png' },
  });
  assert(cfPre.status === 200 && cfPre.data.key.startsWith('frames/custom/'), `Custom frame presign failed: ${cfPre.status}`);
  const cfPut = await fetch(`${BASE}${cfPre.data.uploadUrl}`, {
    method: cfPre.data.method,
    headers: cfPre.data.headers,
    body: TINY_PNG,
  });
  assert(cfPut.ok, `Custom frame PUT failed: ${cfPut.status}`);
  const cfPatch = await req(`/api/sessions/${sessionId}`, {
    method: 'PATCH',
    token: p1Token,
    json: { customFrameKey: cfPre.data.key, frameBgColor: '#231F20' },
  });
  assert(cfPatch.status === 200 && cfPatch.data.customFrameUrl, 'Custom frame URL should be resolved on host view');
  assert(cfPatch.data.shareSlug === undefined, 'shareSlug MUST be hidden while DRAFT_P1_SHOOTING');
  console.log('✓ Custom PNG frame upload & typography persisted');

  // 5. Invite email must be rejected (409) while DRAFT_P1_SHOOTING
  const earlyInvite = await req(`/api/sessions/${sessionId}/invite-email`, {
    method: 'POST',
    token: p1Token,
    json: { p2Email: 'frenny@example.com' },
  });
  assert(earlyInvite.status === 409, `Expected 409 for invite email while draft, got ${earlyInvite.status}`);

  // 6. Bad host token must 401
  const badAuth = await req(`/api/sessions/${sessionId}`, { token: 'wrong-token' });
  assert(badAuth.status === 401, `Expected 401 for bad token, got ${badAuth.status}`);

  // 7. Shoot L1-L4 (with retake on L1) & confirm
  await uploadSlot(`/api/sessions/${sessionId}/frames/presign`, `/api/sessions/${sessionId}/frames`, 1, p1Token);
  const earlyConfirm = await req(`/api/sessions/${sessionId}/confirm`, { method: 'POST', token: p1Token });
  assert(earlyConfirm.status === 409, `Expected 409 for early confirm, got ${earlyConfirm.status}`);

  await uploadSlot(`/api/sessions/${sessionId}/frames/presign`, `/api/sessions/${sessionId}/frames`, 1, p1Token);
  await uploadSlot(`/api/sessions/${sessionId}/frames/presign`, `/api/sessions/${sessionId}/frames`, 2, p1Token);
  await uploadSlot(`/api/sessions/${sessionId}/frames/presign`, `/api/sessions/${sessionId}/frames`, 3, p1Token);
  await uploadSlot(`/api/sessions/${sessionId}/frames/presign`, `/api/sessions/${sessionId}/frames`, 4, p1Token);

  const confirmed = await req(`/api/sessions/${sessionId}/confirm`, { method: 'POST', token: p1Token });
  assert(confirmed.status === 200 && confirmed.data.shareSlug, 'Confirm should unlock shareSlug');
  const slug = confirmed.data.shareSlug;
  console.log(`✓ P1 shot L1-L4 (with retake) and unlocked /b/${slug}`);

  // 8. Send automated Person 2 Invite Email (with Person 1 email for thank-you follow-up)
  const inviteRes = await req(`/api/sessions/${sessionId}/invite-email`, {
    method: 'POST',
    token: p1Token,
    json: { p2Email: 'frenny@example.com', p1Email: 'host@example.com', senderName: 'Zeke' },
  });
  assert(inviteRes.status === 200 && inviteRes.data.sent === true && inviteRes.data.inviteSentAt, `Invite email failed: ${inviteRes.status} ${JSON.stringify(inviteRes.data)}`);
  console.log(`✓ Automated invite email dispatched (${inviteRes.data.provider})`);

  // 9. Verify 403 Forbidden gate while status === 'DRAFT_P1_SHOOTING'
  if (DRAFT_SLUG) {
    const gated = await req(`/api/b/${DRAFT_SLUG}`);
    assert(gated.status === 403, `Expected 403 Forbidden for DRAFT_P1_SHOOTING slug, got ${gated.status}`);
    console.log(`✓ GET /api/b/${DRAFT_SLUG} returned 403 Forbidden while DRAFT_P1_SHOOTING`);
  }

  // 10. Partner opens /api/b/:slug and receives exact customFrameUrl, bg color, and typography
  const partnerReady = await req(`/api/b/${slug}`);
  assert(partnerReady.status === 200 && partnerReady.data.status === 'READY_TO_SHARE', 'Partner GET should be READY_TO_SHARE');
  assert(partnerReady.data.customFrameUrl, 'Partner MUST receive customFrameUrl');
  assert(partnerReady.data.frameBgColor === '#231F20', 'Partner MUST receive frameBgColor');
  assert(partnerReady.data.customTexts.fontFamily === 'Pacifico', 'Partner MUST receive fontFamily');
  assert(partnerReady.data.hasHostEmail === true, 'Partner view should know host email is on file without exposing it');
  assert(partnerReady.data.p1Email === undefined, 'Partner view should NOT expose raw p1Email');

  // Verify custom frame asset has CORS header for canvas safety
  const cfGet = await fetch(`${BASE}${partnerReady.data.customFrameUrl}`);
  assert(cfGet.ok && cfGet.headers.get('access-control-allow-origin') === '*', 'Custom frame asset must serve CORS header');

  // 11. Partner starts and shoots R1-R4
  const started = await req(`/api/b/${slug}/start`, { method: 'POST' });
  assert(started.status === 200, 'Partner start failed');
  for (const row of [1, 2, 3, 4]) {
    await uploadSlot(`/api/b/${slug}/frames/presign`, `/api/b/${slug}/frames`, row);
  }
  const completed = await req(`/api/b/${slug}/complete`, { method: 'POST' });
  assert(completed.status === 200 && completed.data.status === 'COMPLETED', 'Partner complete failed');
  console.log('✓ P2 synced custom frame, shot R1-R4, and completed strip');

  // 12. Strict role ownership: Person 2 CANNOT overwrite frame/text/song (403); Person 1 CAN update post-lock
  const p2PatchBlocked = await req(`/api/b/${slug}`, {
    method: 'PATCH',
    json: { frameTemplateId: 'pop_art' },
  });
  assert(p2PatchBlocked.status === 403, `Expected 403 when P2 tries to PATCH settings, got ${p2PatchBlocked.status}`);

  const p2CustomBlocked = await req(`/api/b/${slug}/custom-frame/presign`, {
    method: 'POST',
    json: { contentType: 'image/png' },
  });
  assert(p2CustomBlocked.status === 403, `Expected 403 when P2 tries to presign custom frame, got ${p2CustomBlocked.status}`);

  const p1Patched = await req(`/api/sessions/${sessionId}`, {
    method: 'PATCH',
    token: p1Token,
    json: {
      customTexts: { fontFamily: 'Playfair Display', fontSize: 52, align: 'left', textColor: '#FFFFFF', customFrameMode: 'border' },
      music: { trackId: firstTrack.id, startSec: 2, durationSec: 10 },
    },
  });
  assert(p1Patched.status === 200 && p1Patched.data.customTexts.fontSize === 52, 'P1 post-lock PATCH failed');
  assert(p1Patched.data.customTexts.customFrameMode === 'border', 'customFrameMode not saved');
  assert(p1Patched.data.music.trackId === firstTrack.id, 'Music track not saved');

  const p2SeesLocked = await req(`/api/b/${slug}`);
  assert(p2SeesLocked.status === 200 && p2SeesLocked.data.customTexts.customFrameMode === 'border', 'P2 should see updated locked settings');
  console.log('✓ Role ownership enforced (P2 edit blocked with 403; P1 post-lock customization synced)');

  // 13. Feedback WITHOUT consent -> saves feedback + sends automated thank-you email, does NOT publish
  const fbNoConsent = await req(`/api/b/${slug}/feedback`, {
    method: 'POST',
    json: { rating: 5, tags: ['Pose-matching fun', 'Custom frame upload'], comment: 'Loved it!', consentPublicGallery: false },
  });
  assert(fbNoConsent.status === 201 && fbNoConsent.data.published === false, 'Unchecked consent must NOT publish');
  assert(fbNoConsent.data.thankYouSent === true, 'Automated thank-you email should be sent when p1_email is on file');
  console.log(`✓ Post-feedback thank-you email sent (${fbNoConsent.data.emailProvider}) without publishing private strip`);

  // 14. Host feedback endpoint (/api/sessions/:id/feedback) with explicit opt-in consent
  const compPre = await req(`/api/b/${slug}/composite/presign`, { method: 'POST', json: { contentType: 'image/jpeg' } });
  assert(compPre.status === 200, 'Composite presign failed');
  const compPut = await fetch(`${BASE}${compPre.data.uploadUrl}`, {
    method: compPre.data.method,
    headers: compPre.data.headers,
    body: TINY_JPEG,
  });
  assert(compPut.ok, 'Composite PUT failed');

  const fbConsent = await req(`/api/sessions/${sessionId}/feedback`, {
    method: 'POST',
    token: p1Token,
    json: {
      rating: 5,
      tags: ['Love the frames', 'Smooth export'],
      displayName: 'e2e_duo',
      consentPublicGallery: true,
      compositeKey: compPre.data.key,
    },
  });
  assert(fbConsent.status === 201 && fbConsent.data.published === true && fbConsent.data.thankYouSent === true, 'Opt-in consent via host feedback route should publish & thank');

  const galleryAfter = await req('/api/gallery');
  assert(galleryAfter.status === 200 && galleryAfter.data.items.some((i) => i.displayName === 'e2e_duo'), 'Published strip missing from /api/gallery');
  console.log('✓ Opt-in gallery publishing verified');

  // 15. Permanent deletion cascades cleanly
  const del = await req(`/api/b/${slug}`, { method: 'DELETE' });
  assert(del.status === 200 && del.data.deleted === true, 'Permanent delete failed');
  const afterDel = await req(`/api/b/${slug}`);
  assert(afterDel.status === 404, `Expected 404 after permanent delete, got ${afterDel.status}`);
  const galleryAfterDel = await req('/api/gallery');
  assert(!galleryAfterDel.data.items.some((i) => i.displayName === 'e2e_duo'), 'Deleted strip must be removed from gallery');
  console.log('✓ Permanent deletion cascades cleanly (frames, custom PNG, gallery item, session)');

  // 16. Cleanup cron
  const cron = await req('/api/cron/cleanup');
  assert(cron.status === 200 && typeof cron.data.expiredSessions === 'number', `Cleanup cron failed: ${cron.status}`);
  console.log('✓ Cleanup cron verified');

  // 17. Business Mode: reserved slug blocked (409), instant ACTIVE signup, single-use magic link & session cookie
  const reserved = await req('/api/business/signup', {
    method: 'POST',
    json: { name: 'Reserved Test', slug: 'admin', ownerEmail: 'reserved@example.com' },
  });
  assert(reserved.status === 409, `Expected 409 for reserved slug "admin", got ${reserved.status}`);

  const bizSlug = `e2e-cafe-${Date.now().toString(36).slice(-6)}`;
  const bizEmail = `${bizSlug}@example.com`;
  const signup = await req('/api/business/signup', {
    method: 'POST',
    json: {
      name: 'E2E Matcha Studio',
      slug: bizSlug,
      ownerEmail: bizEmail,
      businessType: 'cafe',
      websiteUrl: 'https://example.com',
    },
  });
  assert(signup.status === 201, `Business signup failed: ${signup.status} ${JSON.stringify(signup.data)}`);
  assert(signup.data.business?.status === 'ACTIVE', 'Business account MUST be ACTIVE immediately with no approval gate');
  assert(typeof signup.data.devVerifyUrl === 'string' && signup.data.devVerifyUrl.includes('token='), 'Dev magic link URL expected in local dev');

  const verifyUrlObj = new URL(signup.data.devVerifyUrl);
  const verifyPath = `${verifyUrlObj.pathname}${verifyUrlObj.search}`;
  const verify1 = await req(verifyPath, { headers: { Accept: 'application/json' } });
  assert(verify1.status === 200 && verify1.data.ok === true, `Magic link verify failed: ${verify1.status} ${JSON.stringify(verify1.data)}`);
  const setCookie = verify1.headers.get('set-cookie') || '';
  const cookieMatch = setCookie.match(/fs_biz_session=([^;]+)/);
  assert(cookieMatch && cookieMatch[1], 'fs_biz_session HttpOnly cookie must be issued on verify');
  const bizCookie = `fs_biz_session=${cookieMatch[1]}`;

  // Replay of single-use magic link must fail with 401
  const verifyReplay = await req(verifyPath, { headers: { Accept: 'application/json' } });
  assert(verifyReplay.status === 401, `Expected 401 on magic link replay, got ${verifyReplay.status}`);

  // Login endpoint never enumerates emails (always 200)
  const loginUnknown = await req('/api/business/login', { method: 'POST', json: { email: 'nonexistent@example.com' } });
  assert(loginUnknown.status === 200 && loginUnknown.data.ok === true, 'Business login must return 200 even for unknown emails');
  console.log(`✓ Business signup (ACTIVE immediately) & single-use magic link verified for /kiosk/${bizSlug}`);

  // 18. Authenticated business profile update & scoped frame isolation from global /api/frames
  const me1 = await req('/api/business/me', { headers: { Cookie: bizCookie } });
  assert(me1.status === 200 && me1.data.business.slug === bizSlug, `GET /api/business/me failed: ${me1.status}`);
  assert(me1.data.business.emailVerifiedAt, 'emailVerifiedAt should be set after verify');

  const patchBiz = await req('/api/business/me', {
    method: 'PATCH',
    headers: { Cookie: bizCookie },
    json: {
      defaultHeaderText: 'MATCHA STUDIO',
      defaultFooterText: 'Show strip for 10% off!',
      printerWidthMm: 80,
      ditherMode: 'floyd_steinberg',
      thermalContrast: 1.15,
      autoResetSec: 25,
      kioskCaptureMode: 'solo_4',
    },
  });
  assert(
    patchBiz.status === 200 &&
      patchBiz.data.business.printerWidthMm === 80 &&
      patchBiz.data.business.kioskCaptureMode === 'solo_4',
    `PATCH /api/business/me failed: ${patchBiz.status}`,
  );

  // Upload a business-scoped custom PNG frame
  const bfPre = await req('/api/business/frames/presign', {
    method: 'POST',
    headers: { Cookie: bizCookie },
    json: { name: 'Matcha Border', contentType: 'image/png', sizeBytes: TINY_PNG.length },
  });
  assert(bfPre.status === 200 && bfPre.data.key.startsWith('frames/business/'), `Business frame presign failed: ${bfPre.status}`);
  const bfPut = await fetch(`${BASE}${bfPre.data.uploadUrl}`, {
    method: bfPre.data.method,
    headers: bfPre.data.headers,
    body: TINY_PNG,
  });
  assert(bfPut.ok, `Business frame PUT failed: ${bfPut.status}`);

  const bfCreate = await req('/api/business/frames', {
    method: 'POST',
    headers: { Cookie: bizCookie },
    json: { name: 'Matcha Border', overlayStorageKey: bfPre.data.key, defaultBgColor: '#1F6E73' },
  });
  assert(bfCreate.status === 201 && bfCreate.data.frame?.slug, `Business frame create failed: ${bfCreate.status}`);
  const scopedSlug = bfCreate.data.frame.slug;

  // Verify global public /api/frames strictly excludes business-scoped frames
  const globalFrames = await req('/api/frames');
  assert(
    globalFrames.status === 200 && !globalFrames.data.templates.some((t) => t.slug === scopedSlug),
    'Business-scoped frame MUST NOT leak into global /api/frames',
  );
  console.log('✓ Business settings & scoped frame isolation from global catalog verified');

  // 19. In-Person Kiosk (/kiosk/{slug}) session creation, solo_4 capture, completion, QR digital link & stats
  const kioskCfg = await req(`/api/kiosk/${bizSlug}`);
  assert(
    kioskCfg.status === 200 &&
      kioskCfg.data.kiosk.slug === bizSlug &&
      kioskCfg.data.kiosk.frames.some((f) => f.slug === scopedSlug),
    `GET /api/kiosk/${bizSlug} failed: ${kioskCfg.status}`,
  );

  const kCreated = await req(`/api/kiosk/${bizSlug}/sessions`, {
    method: 'POST',
    json: { frameTemplateId: scopedSlug },
  });
  assert(kCreated.status === 201 && kCreated.data.sessionId && kCreated.data.p1Token && kCreated.data.shareSlug, 'Kiosk session creation failed');
  const { sessionId: kSessId, p1Token: kToken, shareSlug: kShareSlug } = kCreated.data;

  for (const row of [1, 2, 3, 4]) {
    await uploadSlot(`/api/sessions/${kSessId}/frames/presign`, `/api/sessions/${kSessId}/frames`, row, kToken);
  }
  const kComplete = await req(`/api/kiosk/${bizSlug}/sessions/${kSessId}/complete`, {
    method: 'POST',
    token: kToken,
    json: { captureMode: 'solo_4' },
  });
  assert(kComplete.status === 200 && kComplete.data.status === 'COMPLETED', `Kiosk complete failed: ${kComplete.status}`);

  // Guest scans QR code -> /api/b/{shareSlug} returns COMPLETED digital strip
  const kDigital = await req(`/api/b/${kShareSlug}`);
  assert(
    kDigital.status === 200 && kDigital.data.status === 'COMPLETED' && kDigital.data.frames.length === 8,
    `Kiosk digital QR view failed: ${kDigital.status} frames=${kDigital.data?.frames?.length}`,
  );

  // Thermal print analytics beacon updates business stats
  const printBeacon = await req('/api/analytics', {
    method: 'POST',
    json: {
      event: 'thermal_print_triggered',
      widthMm: 80,
      ditherMode: 'floyd_steinberg',
      method: 'browser',
      themeId: scopedSlug,
      businessId: signup.data.business.id,
      sessionId: kSessId,
    },
  });
  assert(printBeacon.status === 200, 'Thermal print analytics beacon failed');

  const meAfter = await req('/api/business/me', { headers: { Cookie: bizCookie } });
  assert(
    meAfter.status === 200 && meAfter.data.stats.totalStrips >= 1 && meAfter.data.stats.thermalPrints >= 1,
    `Expected business stats >= 1 strip & thermal print, got ${JSON.stringify(meAfter.data.stats)}`,
  );

  // Clean up test kiosk session + scoped frame + logout revocation
  const kDel = await req(`/api/b/${kShareSlug}`, { method: 'DELETE' });
  assert(kDel.status === 200, 'Kiosk session delete failed');
  const bfDel = await req(`/api/business/frames/${bfCreate.data.frame.id}`, {
    method: 'DELETE',
    headers: { Cookie: bizCookie },
  });
  assert(bfDel.status === 200, 'Business frame delete failed');
  const logoutRes = await req('/api/business/logout', { method: 'POST', headers: { Cookie: bizCookie } });
  assert(logoutRes.status === 200, 'Business logout failed');
  const meRevoked = await req('/api/business/me', { headers: { Cookie: bizCookie } });
  assert(meRevoked.status === 401, `Expected 401 after logout, got ${meRevoked.status}`);
  console.log('✓ In-person kiosk lifecycle, QR digital copy, thermal analytics & session logout verified');

  // 20. Business password signup & password login (works immediately with no custom domain)
  const pwSlug = `e2e-cafe-pw-${Date.now().toString(36).slice(-5)}`;
  const pwEmail = `${pwSlug}@example.com`;
  const pwSignup = await req('/api/business/signup', {
    method: 'POST',
    json: { name: 'E2E Espresso Bar', slug: pwSlug, ownerEmail: pwEmail, password: 'strongpassword123' },
  });
  assert(pwSignup.status === 201 && pwSignup.data.signedIn === true, `Password signup failed: ${pwSignup.status}`);
  const pwLogin = await req('/api/business/login', {
    method: 'POST',
    json: { email: pwEmail, password: 'strongpassword123' },
  });
  assert(pwLogin.status === 200 && pwLogin.data.signedIn === true, `Password login failed: ${pwLogin.status}`);
  const pwBad = await req('/api/business/login', {
    method: 'POST',
    json: { email: pwEmail, password: 'wrongpassword' },
  });
  assert(pwBad.status === 401, `Expected 401 for wrong password, got ${pwBad.status}`);
  console.log('✓ Business password signup & login verified');

  console.log('\nALL E2E CHECKS PASSED.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
