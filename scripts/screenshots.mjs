// Take portfolio screenshots of the live site.
//   node --env-file=.env.local scripts/screenshots.mjs
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const SITE = process.env.SCREENSHOT_SITE || 'https://chess-puzzle-demo.vercel.app';
const OUT  = 'docs/screenshots';
const TEST_EMAIL = `screenshot-bot-${Date.now()}@example.com`;
const TEST_PASS  = 'P0rtf0l1o-Sh0t-' + Math.random().toString(36).slice(2, 10);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Missing env vars'); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });

await mkdir(OUT, { recursive: true });

// ─── 1. Create a temp admin user (we'll delete them at the end) ──────
console.log(`Creating test admin user: ${TEST_EMAIL}`);
const { data: created, error: cErr } = await sb.auth.admin.createUser({
  email: TEST_EMAIL,
  password: TEST_PASS,
  email_confirm: true,
  user_metadata: { display_name: 'Screenshot Bot' },
});
if (cErr) { console.error('Create user failed:', cErr.message); process.exit(1); }
const userId = created.user.id;

// Mark them admin in profiles (trigger created the row at signup)
await sb.from('profiles').update({ is_admin: true }).eq('id', userId);
console.log(`  ✓ ${userId} (admin)`);

// ─── 2. Launch browser ──────────────────────────────────────────────
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

async function shot(name, opts = {}) {
  const filename = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: filename, fullPage: opts.fullPage ?? false });
  console.log(`  📸 ${filename}`);
}

// ─── 3. Public pages (anonymous) ────────────────────────────────────
console.log('\n→ Public pages');
await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await shot('01-home-anonymous');

await page.goto(`${SITE}/pricing`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await shot('02-pricing');

// ─── 4. Log in ─────────────────────────────────────────────────────
console.log('\n→ Logging in as test admin');
await page.goto(`${SITE}/login`, { waitUntil: 'networkidle' });
await page.fill('input[type="email"]', TEST_EMAIL);
await page.fill('input[type="password"]', TEST_PASS);
await page.locator('form button').filter({ hasText: /Log in/i }).first().click();
await page.waitForLoadState('networkidle');
await page.waitForTimeout(2000);

// ─── 5. Home page when logged in ───────────────────────────────────
console.log('\n→ Logged-in pages');
await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await shot('03-home-logged-in');

// ─── 6. Puzzle player ──────────────────────────────────────────────
await page.goto(`${SITE}/pack/mate-in-1`, { waitUntil: 'networkidle' });
// react-chessboard needs an extra moment to render piece images
await page.waitForTimeout(2500);
await shot('04-puzzle-player');

// Multiple-choice puzzle
await page.goto(`${SITE}/pack/piece-safety`, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await shot('05-puzzle-multiple-choice');

// ─── 7. Admin panel ────────────────────────────────────────────────
console.log('\n→ Admin panel');
await page.goto(`${SITE}/admin`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await shot('06-admin-dashboard');

await page.goto(`${SITE}/admin/packs`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await shot('07-admin-packs-list');

await page.goto(`${SITE}/admin/plans`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await shot('08-admin-plans');

// ─── 8. Cleanup ────────────────────────────────────────────────────
await browser.close();
console.log('\n→ Cleaning up test user');
await sb.auth.admin.deleteUser(userId);
console.log('  ✓ deleted');

console.log(`\n✓ Done. Screenshots in ${OUT}/`);
