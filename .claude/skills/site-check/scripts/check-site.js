#!/usr/bin/env node
// Site check for the Lakeview website. Read-only: serves the site from memory
// on a local port, checks it in a headless browser, and prints the results.
// It never writes, changes or deletes any file.
//
// Usage (from the repository root):
//   node .claude/skills/site-check/scripts/check-site.js docs spec.md

const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const DOCS = path.resolve(process.argv[2] || 'docs');
const SPEC = path.resolve(process.argv[3] || 'spec.md');
const spec = fs.readFileSync(SPEC, 'utf8');

let failures = 0;
const pass = (ok, msg) => { if (!ok) failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const info = (msg) => console.log('     ' + msg);

// ---- Expected values, read from the spec ----
const phoneText = (spec.match(/\*\*Phone:\*\*\s*(\(\d{3}\) \d{3}-\d{4})/) || [])[1];
const email = (spec.match(/\*\*Request email:\*\*\s*([\w.+-]+@[\w.-]+\.\w+)/) || [])[1];
const phoneTel = phoneText ? 'tel:+1' + phoneText.replace(/\D/g, '') : null;
const plans = [...spec.matchAll(/\|\s*(\w+)\s*\|\s*\$(\d+) a month\s*\|\s*\$(\d+) a year\s*\|/g)]
  .map(m => ({ plan: m[1], monthly: m[2], annual: m[3] }));
const specPages = [...(spec.match(/## 3\. Must-haves[\s\S]*?(?=\n## )/) || [''])[0]
  .matchAll(/\*\*([^*]+)\*\* page/g)].map(m => m[1]);

// ---- Tiny read-only static server ----
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(DOCS, rel);
  if (!file.startsWith(DOCS + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const jsErrors = [];
  page.on('pageerror', e => jsErrors.push(e.message));

  console.log('Expected from spec: pages ' + JSON.stringify(specPages) + ', phone ' + phoneText + ', email ' + email);
  console.log('Plans: ' + plans.map(p => `${p.plan} $${p.monthly}/month $${p.annual}/year`).join(', '));
  pass(specPages.length && phoneText && email && plans.length, 'spec values found');

  // ---- 1. Pages and links ----
  console.log('\n== 1. Pages and links');
  await page.goto(BASE + 'index.html');
  const menu = await page.$$eval('nav a', as => as.map(a => ({ text: a.innerText.trim(), href: a.getAttribute('href') })));
  info('Menu: ' + menu.map(m => `${m.text} -> ${m.href}`).join(', '));
  for (const name of specPages) pass(menu.some(m => m.text === name), `spec page "${name}" is in the menu`);
  for (const m of menu) {
    const r = await fetch(BASE + m.href);
    pass(r.status === 200, `menu link ${m.href} opens a page (HTTP ${r.status})`);
  }
  const pages = menu.map(m => m.href.split('#')[0].split('?')[0]).filter((v, i, a) => a.indexOf(v) === i);
  const menuSig = menu.map(m => m.href).join(',');
  let links = 0; const broken = [];
  for (const pg of pages) {
    await page.goto(BASE + pg);
    const sig = await page.$$eval('nav a', as => as.map(a => a.getAttribute('href')).join(','));
    pass(sig === menuSig, `${pg}: menu matches the Home page menu`);
    const hrefs = await page.$$eval('a[href]', as => as.map(a => a.getAttribute('href')));
    for (const h of hrefs) {
      if (/^(tel|mailto|https?):/.test(h)) continue;
      links++;
      const url = new URL(h, BASE + pg);
      const res = await fetch(url.origin + url.pathname);
      if (res.status !== 200) { broken.push(`${pg} -> ${h} (page missing)`); continue; }
      const body = await res.text();
      if (url.hash && !body.includes(`id="${url.hash.slice(1)}"`)) broken.push(`${pg} -> ${h} (section missing)`);
    }
  }
  pass(broken.length === 0, `${links} links between pages checked` + (broken.length ? ': ' + broken.join('; ') : ', none broken'));
  // Services buttons pre-select the form
  await page.goto(BASE + 'services.html');
  const serviceLinks = await page.$$eval('a[href*="?service="]', as => as.map(a => a.getAttribute('href')));
  for (const h of serviceLinks) {
    await page.goto(BASE + h);
    const wanted = new URL(h, BASE).searchParams.get('service');
    const chosen = await page.$eval('select', s => s.value).catch(() => null);
    pass(chosen === wanted, `${h} opens the form with "${wanted}" chosen (got "${chosen}")`);
  }

  // ---- 2. Prices ----
  console.log('\n== 2. Prices');
  await page.goto(BASE + 'pricing.html');
  const read = () => page.$$eval('.plan', ps => ps.map(p => ({
    plan: p.querySelector('h2, h3').innerText.trim(),
    amount: p.querySelector('.amount').innerText.trim(),
    per: p.querySelector('.per').innerText.trim(),
    note: (p.querySelector('.price-note') || { innerText: '' }).innerText.trim()
  })));
  const monthly = await read();
  await page.click('label[for="billing-annual"]');
  const annual = await read();
  await page.click('label[for="billing-monthly"]');
  const back = await read();
  console.log('     Plan     | Spec monthly | Site monthly | Spec annual | Site annual');
  for (const p of plans) {
    const m = monthly.find(x => x.plan === p.plan) || {}, a = annual.find(x => x.plan === p.plan) || {}, b = back.find(x => x.plan === p.plan) || {};
    console.log(`     ${p.plan.padEnd(8)} | $${p.monthly.padEnd(11)} | ${(m.amount + ' ' + m.per).padEnd(12)} | $${p.annual.padEnd(10)} | ${a.amount} ${a.per}`);
    pass(m.amount === '$' + p.monthly && m.per === 'a month', `${p.plan} monthly price`);
    pass(a.amount === '$' + p.annual && a.per === 'a year', `${p.plan} annual price`);
    pass(b.amount === '$' + p.monthly && b.per === 'a month', `${p.plan} back to monthly`);
    pass(m.note === `or $${p.annual} a year`, `${p.plan} note "${m.note}"`);
  }
  pass(monthly.length === plans.length, `${monthly.length} plans on the page, ${plans.length} in the spec`);
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const nj = await noJs.newPage();
  await nj.goto(BASE + 'pricing.html');
  const noJsPrices = await nj.$$eval('.price .amount', e => e.map(x => x.textContent.trim()));
  pass(JSON.stringify(noJsPrices) === JSON.stringify(plans.map(p => '$' + p.monthly)), 'without JavaScript, monthly prices show ' + JSON.stringify(noJsPrices));
  await noJs.close();
  const allowed = new Set(plans.flatMap(p => ['$' + p.monthly, '$' + p.annual]));
  for (const pg of pages.filter(p => p !== 'pricing.html')) {
    await page.goto(BASE + pg);
    const found = [...new Set((await page.evaluate(() => document.body.innerText)).match(/\$\d[\d,]*(\.\d\d)?/g) || [])];
    pass(found.every(f => allowed.has(f)), `${pg}: prices mentioned ${JSON.stringify(found)}`);
  }

  // ---- 3. Phone and email ----
  console.log('\n== 3. Phone and email');
  for (const pg of pages) {
    await page.goto(BASE + pg);
    const text = await page.evaluate(() => document.body.innerText);
    const tels = await page.$$eval('a[href^="tel:"]', as => as.map(a => a.getAttribute('href')));
    const mails = await page.$$eval('a[href^="mailto:"]', as => as.map(a => a.getAttribute('href').split('?')[0]));
    const phones = [...new Set(text.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}/g) || [])];
    const emails = [...new Set((text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []))];
    pass(text.includes(phoneText), `${pg}: shows ${phoneText}`);
    pass(phones.every(p => p === phoneText), `${pg}: no other phone numbers ${JSON.stringify(phones)}`);
    pass(tels.length > 0 && tels.every(t => t === phoneTel), `${pg}: ${tels.length} tap-to-call links all dial ${phoneTel}`);
    pass(text.includes(email), `${pg}: shows ${email}`);
    pass(emails.every(e => e === email), `${pg}: no other email addresses ${JSON.stringify(emails)}`);
    pass(mails.every(m => m === 'mailto:' + email), `${pg}: ${mails.length} email links all use ${email}`);
  }
  const reqJsPath = path.join(DOCS, 'js', 'request.js');
  if (fs.existsSync(reqJsPath)) {
    const reqJs = fs.readFileSync(reqJsPath, 'utf8');
    const to = (reqJs.match(/TO\s*=\s*'([^']+)'/) || [])[1];
    pass(to === email, `request form sends to ${to}`);
  }

  // ---- 4. Images and form labels ----
  console.log('\n== 4. Images and form labels');
  for (const pg of pages) {
    await page.goto(BASE + pg);
    const imgs = await page.$$eval('img, svg, picture, input[type="image"], area, object, [role="img"]', es => es.map(e => {
      const hidden = e.getAttribute('aria-hidden') === 'true' || !!(e.parentElement && e.parentElement.closest('[aria-hidden="true"]'));
      const alt = e.getAttribute('alt');
      const label = e.getAttribute('aria-label') || (e.querySelector && e.querySelector('title') ? e.querySelector('title').textContent : '');
      return { tag: e.tagName.toLowerCase(), decorative: hidden || alt === '', described: !!(alt || label) };
    }));
    const missing = imgs.filter(i => !i.decorative && !i.described);
    pass(missing.length === 0, `${pg}: ${imgs.filter(i => i.tag === 'img').length} pictures, ${imgs.filter(i => i.tag === 'svg').length} icons; ${imgs.filter(i => i.decorative).length} decorative and hidden from screen readers; ${missing.length} missing a description`);
    const fields = await page.$$eval('input:not([type="hidden"]), select, textarea', es => es.map(e => {
      const l = e.labels && e.labels[0];
      return { id: e.id || e.name, label: l ? l.innerText.replace(/\s+/g, ' ').trim() : '' };
    }));
    for (const f of fields) pass(!!f.label, `${pg}: field "${f.id}" has label "${f.label}"`);
  }
  const cssDir = path.join(DOCS, 'css');
  const bg = fs.existsSync(cssDir) && fs.readdirSync(cssDir).some(f => /url\(/.test(fs.readFileSync(path.join(cssDir, f), 'utf8')));
  info('Background images in CSS: ' + (bg ? 'yes - check them by hand' : 'none'));

  pass(jsErrors.length === 0, 'no JavaScript errors' + (jsErrors.length ? ': ' + jsErrors.join(' | ') : ''));
  await browser.close();
  server.close();
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nALL CHECKS PASSED');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('Could not run the site check: ' + e.message); server.close(); process.exit(2); });
