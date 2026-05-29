// Retake just the screenshots affected by the YouTube ID cleanup.
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

const SITE = 'https://chess-puzzle-demo.vercel.app';
const OUT  = 'docs/screenshots';
const TEST_EMAIL = `screenshot-bot-${Date.now()}@example.com`;
const TEST_PASS  = 'P0rtf0l1o-Sh0t-' + Math.random().toString(36).slice(2, 10);

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const { data: created } = await sb.auth.admin.createUser({
  email: TEST_EMAIL, password: TEST_PASS, email_confirm: true,
  user_metadata: { display_name: 'Demo User' },
});
const userId = created.user.id;
await sb.from('profiles').update({ is_admin: true }).eq('id', userId);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log(`  📸 ${n}.png`); };

// Anonymous home
await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await shot('01-home-anonymous');

// Log in
await page.goto(`${SITE}/login`, { waitUntil: 'networkidle' });
await page.fill('input[type="email"]', TEST_EMAIL);
await page.fill('input[type="password"]', TEST_PASS);
await page.locator('form button').filter({ hasText: /Log in/i }).first().click();
await page.waitForLoadState('networkidle');
await page.waitForTimeout(2000);

// Logged-in home
await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await shot('03-home-logged-in');

// MC puzzle (no more rickroll)
await page.goto(`${SITE}/pack/piece-safety`, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await shot('05-puzzle-multiple-choice');

await browser.close();
await sb.auth.admin.deleteUser(userId);
console.log('Done.');
