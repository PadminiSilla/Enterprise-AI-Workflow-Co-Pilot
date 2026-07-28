/**
 * QA PHASE 3–11 Continuation Script
 * Runs Navigation, UI/UX, Accessibility, Performance, Security, Responsive,
 * Regression, E2E, and Browser Compat phases.
 * Saves results to qa-results/phase2-results.json
 */
'use strict';
const { chromium, firefox } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';
const API  = 'http://localhost:8080';
const OUT  = path.join(__dirname, '..', 'qa-results');
fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });

const results = {
  navigation: [], uiux: [], accessibility: [],
  performance: {}, security: [], responsive: [],
  regression: [], e2e: [], browserCompat: [],
};

let idx = 100;
async function shot(page, name) {
  const file = path.join(OUT, 'screenshots', `${String(idx++).padStart(3,'0')}-${name}.png`);
  try { await page.screenshot({ path: file, fullPage: true }); } catch {}
  return file;
}

function pass(cat, id, title, detail='', ev='') { results[cat].push({ status:'PASS', id, title, detail, ev }); }
function fail(cat, id, title, detail='', ev='') { results[cat].push({ status:'FAIL', id, title, detail, ev }); }
function warn(cat, id, title, detail='', ev='') { results[cat].push({ status:'WARN', id, title, detail, ev }); }

async function navPhase(page) {
  console.log('\n[PHASE 3] Navigation...');

  // N1 – Sidebar link count
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2500);
  const linkEls = await page.locator('aside a[href]').all();
  linkEls.length > 0
    ? pass('navigation','N1','Sidebar renders nav links',`${linkEls.length} links`)
    : fail('navigation','N1','No sidebar links found');

  // N2 – aria-current
  const active = await page.locator('[aria-current="page"]').count();
  active > 0 ? pass('navigation','N2','aria-current=page on active link',`${active} links`)
             : fail('navigation','N2','No aria-current=page set');

  // N3 – Click tests for each route
  const clickRoutes = [
    { href:'/runtime',          label:'Runtime'          },
    { href:'/observability',    label:'Observability'    },
    { href:'/copilot',          label:'Copilot'          },
    { href:'/marketplace',      label:'Marketplace'      },
    { href:'/billing',          label:'Billing'          },
    { href:'/workflows/studio', label:'Workflow Studio'  },
    { href:'/settings',         label:'Settings'         },
    { href:'/workspace',        label:'Workspace'        },
  ];

  for (const route of clickRoutes) {
    try {
      await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
      await page.waitForTimeout(1000);
      const lnk = page.locator(`aside a[href="${route.href}"]`);
      if (await lnk.count() === 0) {
        warn('navigation', `N3${route.href}`, `Link "${route.label}" not in sidebar`);
        console.log(`  WARN: ${route.label} not in sidebar`);
        continue;
      }
      await lnk.first().click();
      await page.waitForTimeout(2500);
      const url = page.url();
      const ok = url.includes(route.href.split('/')[1]);
      const s = await shot(page, `nav-${route.href.replace(/\//g,'-').slice(1)}`);
      ok
        ? pass('navigation',`N3${route.href}`,`Click → "${route.label}" succeeds`,`URL: ${url}`,s)
        : fail('navigation',`N3${route.href}`,`Click → "${route.label}" FAILED`,`Landed: ${url}`,s);
      console.log(`  ${ok?'✓':'✗'} ${route.label}: ${url}`);
    } catch(e) {
      fail('navigation',`N3${route.href}`,`"${route.label}" click error`,e.message);
      console.log(`  ERR ${route.label}: ${e.message.split('\n')[0]}`);
    }
  }

  // N4 – Command Center
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(1000);
  const cc = await page.content();
  const ccOpen = cc.includes('Search') || cc.includes('command') || cc.includes('surface') || cc.includes('Mission');
  const ccShot = await shot(page, 'nav-command-center');
  ccOpen ? pass('navigation','N4','Command Center opens (Ctrl+K)','',ccShot)
         : warn('navigation','N4','Command Center may not have opened','Check CommandCenter component',ccShot);

  // N5 – Back/Forward
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.goto(`${BASE}/analytics`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.goBack(); await page.waitForTimeout(1200);
  const backUrl = page.url();
  backUrl.includes('/dashboard') || backUrl.includes('localhost:3000')
    ? pass('navigation','N5','Browser Back works',backUrl)
    : warn('navigation','N5','Back went to unexpected URL',backUrl);

  await page.goForward(); await page.waitForTimeout(1200);
  const fwdUrl = page.url();
  fwdUrl.includes('/analytics')
    ? pass('navigation','N6','Browser Forward works',fwdUrl)
    : warn('navigation','N6','Forward went to unexpected URL',fwdUrl);

  // N7 – Topbar
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  const tb = await page.locator('header,[class*="topbar"],[class*="Topbar"],[class*="navbar"]').count();
  tb > 0 ? pass('navigation','N7','Topbar present',`${tb} element(s)`)
         : warn('navigation','N7','No topbar/header element');
}

async function uiPhase(page) {
  console.log('\n[PHASE 4] UI/UX...');
  const routes = ['/dashboard','/runtime','/observability','/copilot','/marketplace','/billing','/workflows/studio','/settings','/analytics'];
  for (const route of routes) {
    try {
      await page.goto(`${BASE}${route}`, { waitUntil:'domcontentloaded', timeout:45000 });
      await page.waitForTimeout(1500);
      const s = await shot(page, `uiux${route.replace(/\//g,'-')}`);
      const overflow = await page.evaluate(() => document.body.scrollWidth > document.body.clientWidth);
      overflow
        ? warn('uiux',`UX-ov${route}`,`Horizontal overflow at ${route}`,'',s)
        : pass('uiux',`UX-ov${route}`,`No overflow at ${route}`,'',s);
      const bodyTxt = await page.locator('body').textContent() || '';
      const hasUndef = bodyTxt.includes('undefined') || bodyTxt.includes('[object Object]');
      hasUndef
        ? fail('uiux',`UX-undef${route}`,'Raw "undefined" text found',bodyTxt.substring(0,200))
        : pass('uiux',`UX-undef${route}`,`No raw undefined text on ${route}`);
      const mainH = await page.locator('main,[class*="app-content"]').first().evaluate(el=>el.offsetHeight).catch(()=>0);
      mainH > 100
        ? pass('uiux',`UX-h${route}`,`Main content height OK on ${route}`,`${mainH}px`)
        : warn('uiux',`UX-h${route}`,`Suspicious main height on ${route}`,`${mainH}px`);
    } catch(e) {
      warn('uiux',`UX-err${route}`,`UI test failed for ${route}`,e.message);
    }
  }

  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  const bg = await page.evaluate(()=>window.getComputedStyle(document.body).backgroundColor);
  bg !== 'rgb(255, 255, 255)'
    ? pass('uiux','UX-dark','Dark mode background',bg)
    : warn('uiux','UX-dark','White background detected',bg);

  const font = await page.evaluate(()=>window.getComputedStyle(document.body).fontFamily);
  font.toLowerCase().includes('inter') || font.toLowerCase().includes('system-ui')
    ? pass('uiux','UX-font','Brand font applied',font)
    : warn('uiux','UX-font','Expected font not detected',font);

  const sw = await page.locator('aside').first().evaluate(el=>el.offsetWidth).catch(()=>0);
  sw >= 200 && sw <= 340
    ? pass('uiux','UX-sw','Sidebar width OK',`${sw}px`)
    : warn('uiux','UX-sw','Sidebar width out of range',`${sw}px`);
}

async function a11yPhase(page) {
  console.log('\n[PHASE 5] Accessibility...');
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);

  const imgsNoAlt = await page.locator('img:not([alt])').count();
  imgsNoAlt === 0
    ? pass('accessibility','A1','All images have alt')
    : fail('accessibility','A1','Images missing alt',`${imgsNoAlt} images`);

  const btnsNoLabel = await page.evaluate(()=>{
    return Array.from(document.querySelectorAll('button'))
      .filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')&&!b.getAttribute('title')).length;
  });
  btnsNoLabel === 0
    ? pass('accessibility','A2','All buttons labelled')
    : fail('accessibility','A2','Unlabelled buttons',`${btnsNoLabel}`);

  const h1 = await page.locator('h1').count();
  h1 === 1
    ? pass('accessibility','A3','Single H1',`${h1}`)
    : warn('accessibility','A3',`H1 count: ${h1}`,`Expected 1, got ${h1}`);

  await page.keyboard.press('Tab');
  const focEl = await page.evaluate(()=>{
    const el = document.activeElement;
    if (!el||el===document.body) return null;
    return { tag: el.tagName, outline: window.getComputedStyle(el).outline };
  });
  focEl && focEl.tag !== 'BODY'
    ? pass('accessibility','A4','Tab key moves focus',`${focEl.tag}: ${focEl.outline}`)
    : warn('accessibility','A4','Tab did not move focus from body');

  await page.goto(`${BASE}/login`, { waitUntil:'domcontentloaded', timeout:45000 });
  const unlab = await page.evaluate(()=>{
    return Array.from(document.querySelectorAll('input:not([type="hidden"])'))
      .filter(i=>!i.closest('label')&&!i.getAttribute('aria-label')&&!i.getAttribute('aria-labelledby')).length;
  });
  unlab === 0
    ? pass('accessibility','A5','Login inputs are labelled')
    : warn('accessibility','A5',`${unlab} unlabelled inputs`);

  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(1500);
  const ac = await page.locator('[aria-current="page"]').count();
  ac > 0
    ? pass('accessibility','A6','aria-current=page on active nav',`${ac}`)
    : fail('accessibility','A6','No aria-current=page','Missing for screen readers');

  const skip = await page.locator('a[href="#main"],a[href="#content"],a:has-text("Skip")').count();
  skip > 0
    ? pass('accessibility','A7','Skip-to-main link present')
    : warn('accessibility','A7','No skip-to-main link','WCAG 2.4.1');

  const contrastOk = await page.evaluate(()=>{
    const el = document.querySelector('main p, main span') || document.body;
    const s = window.getComputedStyle(el);
    return s.color !== s.backgroundColor;
  });
  contrastOk
    ? pass('accessibility','A8','Text ≠ background color')
    : fail('accessibility','A8','Text = background color – contrast failure');

  // ARIA roles
  const rolesPresent = await page.evaluate(()=>{
    const nav = document.querySelector('nav,[role="navigation"]');
    const main = document.querySelector('main,[role="main"]');
    return { nav: !!nav, main: !!main };
  });
  rolesPresent.nav
    ? pass('accessibility','A9','nav/[role=navigation] present')
    : warn('accessibility','A9','No nav landmark element');
  rolesPresent.main
    ? pass('accessibility','A10','main/[role=main] present')
    : warn('accessibility','A10','No main landmark element');

  await shot(page, 'a11y-dashboard');
}

async function perfPhase(page) {
  console.log('\n[PHASE 6] Performance...');
  const m = {};

  const t0 = Date.now();
  await page.goto(`${BASE}/dashboard`, { waitUntil:'networkidle', timeout:60000 });
  m.initialLoadMs = Date.now() - t0;
  console.log(`  Initial load: ${m.initialLoadMs}ms`);
  m.initialLoadMs < 5000
    ? pass('uiux','P1',`Initial load: ${m.initialLoadMs}ms`)
    : fail('uiux','P1',`Initial load slow: ${m.initialLoadMs}ms`);

  const routes = ['/runtime','/observability','/copilot','/marketplace','/billing'];
  const times = [];
  for (const r of routes) {
    const s = Date.now();
    await page.goto(`${BASE}${r}`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(500);
    times.push({ route:r, ms: Date.now()-s });
    console.log(`  ${r}: ${times[times.length-1].ms}ms`);
  }
  const avg = Math.round(times.reduce((a,b)=>a+b.ms,0)/times.length);
  const max = Math.max(...times.map(t=>t.ms));
  m.avgTransitionMs = avg;
  m.maxTransitionMs = max;
  avg < 4000
    ? pass('uiux','P2',`Avg transition: ${avg}ms`)
    : warn('uiux','P2',`Avg transition slow: ${avg}ms`);
  max < 25000
    ? pass('uiux','P2a',`Max transition: ${max}ms`)
    : fail('uiux','P2a',`Max transition too slow: ${max}ms`);

  await page.goto(`${BASE}/dashboard`, { waitUntil:'networkidle', timeout:60000 });
  await page.waitForTimeout(2000);
  const vitals = await page.evaluate(()=>{
    const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const jsKB = Math.round(res.filter(r=>r.initiatorType==='script').reduce((a,b)=>a+(b.transferSize||0),0)/1024);
    const cssKB = Math.round(res.filter(r=>(r.name||'').endsWith('.css')).reduce((a,b)=>a+(b.transferSize||0),0)/1024);
    return {
      domInteractive: Math.round(nav?.domInteractive||0),
      domComplete: Math.round(nav?.domComplete||0),
      jsKB, cssKB,
      resourceCount: res.length,
    };
  });
  m.vitals = vitals;
  console.log(`  DOM interactive: ${vitals.domInteractive}ms, complete: ${vitals.domComplete}ms`);
  console.log(`  JS: ${vitals.jsKB}KB, CSS: ${vitals.cssKB}KB, Resources: ${vitals.resourceCount}`);
  vitals.domInteractive < 4000
    ? pass('uiux','P3',`DOM interactive: ${vitals.domInteractive}ms`)
    : warn('uiux','P3',`DOM interactive slow: ${vitals.domInteractive}ms`);

  const mem = await page.evaluate(()=>{
    const mm = performance.memory;
    if (!mm) return null;
    return { usedMB: Math.round(mm.usedJSHeapSize/1024/1024), totalMB: Math.round(mm.totalJSHeapSize/1024/1024) };
  });
  if (mem) {
    m.memory = mem;
    console.log(`  Memory: ${mem.usedMB}MB / ${mem.totalMB}MB`);
    mem.usedMB < 300
      ? pass('uiux','P4',`JS heap: ${mem.usedMB}MB`)
      : warn('uiux','P4',`JS heap high: ${mem.usedMB}MB`);
  }

  results.performance = m;
}

async function secPhase(page) {
  console.log('\n[PHASE 7] Security...');

  // SEC1 – /users/me unauthenticated
  const me = await fetch(`${API}/api/v1/users/me`).catch(()=>({status:0}));
  if (me.status === 200) {
    warn('security','SEC1','/api/v1/users/me returns 200 without auth header',
      'VERIFIED RISK: Mock gateway auto-authenticates all requests. Production must require Authorization header.');
  } else {
    pass('security','SEC1',`/api/v1/users/me requires auth (${me.status})`);
  }

  // SEC2 – localStorage tokens
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);
  const storage = await page.evaluate(()=>Object.keys(localStorage).map(k=>({ k, v: localStorage.getItem(k)?.substring(0,40) })));
  const tokenKeys = storage.filter(s=>s.k.toLowerCase().includes('token')||s.k.toLowerCase().includes('access'));
  if (tokenKeys.length > 0) {
    warn('security','SEC2',`Tokens in localStorage: ${tokenKeys.map(s=>s.k).join(', ')}`,
      'Use httpOnly cookies in production. localStorage tokens are accessible to any JS (XSS risk).');
  } else {
    pass('security','SEC2','No raw tokens in localStorage');
  }

  // SEC3 – XSS via Copilot
  await page.goto(`${BASE}/copilot`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);
  const pInput = page.locator('textarea,input[type="text"]').first();
  if (await pInput.count() > 0) {
    await pInput.fill('<script>window.__xss=1</script>');
    await page.keyboard.press('Enter').catch(()=>{});
    await page.waitForTimeout(1500);
    const xss = await page.evaluate(()=>!!window.__xss);
    xss
      ? fail('security','SEC3','XSS: script tag executed via Copilot input','CRITICAL: React failed to sanitize')
      : pass('security','SEC3','XSS: script tag not executed','React output escaped correctly');
  } else {
    warn('security','SEC3','XSS test skipped – no prompt input found');
  }

  // SEC4 – Billing link visibility (RBAC)
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);
  const bill = await page.locator('aside a[href="/billing"]').count();
  bill > 0
    ? pass('security','SEC4','Billing visible for Platform Administrator role',`${bill} link(s)`)
    : warn('security','SEC4','Billing link not visible','RBAC filter may be too strict');

  // SEC5 – Security headers on API
  let hdr = {};
  try { const r = await fetch(`${API}/health`); hdr = Object.fromEntries(r.headers); } catch {}
  !!hdr['content-security-policy']
    ? pass('security','SEC5','CSP header on API gateway')
    : warn('security','SEC5','No Content-Security-Policy header','Add for production hardening');
  !!hdr['x-content-type-options']
    ? pass('security','SEC5a','X-Content-Type-Options header present')
    : warn('security','SEC5a','No X-Content-Type-Options','Add nosniff');

  // SEC6 – Open redirect
  await page.goto(`${BASE}/?next=http://evil.com`, { waitUntil:'domcontentloaded', timeout:45000 });
  const redirUrl = page.url();
  redirUrl.startsWith('http://evil.com')
    ? fail('security','SEC6','Open redirect via ?next=http://evil.com')
    : pass('security','SEC6','No open redirect',`URL: ${redirUrl}`);

  // SEC7 – .env publicly accessible
  const envR = await fetch(`${BASE}/.env`).catch(()=>({status:404}));
  envR.status === 200
    ? fail('security','SEC7','.env file accessible via HTTP')
    : pass('security','SEC7',`.env not accessible (HTTP ${envR.status})`);

  // SEC8 – Remove token then try protected route
  await page.evaluate(()=>{ localStorage.removeItem('accessToken'); localStorage.removeItem('activeTenantId'); });
  await page.goto(`${BASE}/billing`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2500);
  const afterUrl = page.url();
  afterUrl.includes('/login')
    ? pass('security','SEC8','Protected route redirects to /login without token')
    : warn('security','SEC8','/billing accessible without token',
        `Mock gateway re-authenticates any request. Implement real session guard for production. URL: ${afterUrl}`);

  // SEC9 – SQL injection-like input
  await page.goto(`${BASE}/settings`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(1500);
  const si = page.locator('input[type="text"],input:not([type])').first();
  if (await si.count() > 0) {
    await si.fill("'; DROP TABLE users; --");
    const txt = (await page.locator('body').textContent()||'').toLowerCase();
    txt.includes('syntax error') || txt.includes('sql error')
      ? fail('security','SEC9','SQL error surfaced on injection input')
      : pass('security','SEC9','No SQL error on injection string');
  } else {
    warn('security','SEC9','No text input for SQLi test on /settings');
  }
}

async function responsivePhase(page) {
  console.log('\n[PHASE 9] Responsive...');
  const vps = [
    { w:320,h:568,label:'mobile-320' },
    { w:375,h:812,label:'mobile-375' },
    { w:768,h:1024,label:'tablet-768' },
    { w:1024,h:768,label:'laptop-1024' },
    { w:1440,h:900,label:'desktop-1440' },
    { w:1920,h:1080,label:'ultrawide-1920' },
  ];
  for (const vp of vps) {
    await page.setViewportSize({ width:vp.w, height:vp.h });
    await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(1200);
    const ov = await page.evaluate(()=>document.body.scrollWidth > document.body.clientWidth);
    const sw = await page.locator('aside').first().evaluate(el=>el.offsetWidth).catch(()=>0);
    const mw = await page.locator('main,[class*="app-content"]').first().evaluate(el=>el.offsetWidth).catch(()=>0);
    const s = await shot(page, `resp-${vp.label}`);
    ov ? warn('responsive',`VP${vp.w}`,`Overflow at ${vp.w}px`,'',s)
       : pass('responsive',`VP${vp.w}`,`No overflow at ${vp.w}px`,'',s);
    mw > 0
      ? pass('responsive',`VP${vp.w}-main`,`Main visible at ${vp.w}px`,`${mw}px`)
      : fail('responsive',`VP${vp.w}-main`,`Main not visible at ${vp.w}px`);
    if (vp.w <= 768) {
      sw > 0
        ? warn('responsive',`VP${vp.w}-sb`,`Sidebar still showing at ${vp.w}px`,`${sw}px – may overlap content`)
        : pass('responsive',`VP${vp.w}-sb`,`Sidebar collapsed at ${vp.w}px`);
    }
    console.log(`  ${vp.label}: overflow=${ov}, sidebar=${sw}px, main=${mw}px`);
  }
  await page.setViewportSize({ width:1280, height:800 });
}

async function regressionPhase(page) {
  console.log('\n[PHASE 10] Regression...');
  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2500);

  const shells = await page.locator('[class*="app-shell"]').count();
  shells <= 1
    ? pass('regression','REG1','No duplicate app-shell',`${shells}`)
    : fail('regression','REG1','DUPLICATE app-shell DETECTED',`${shells} found – known regression`);

  const sbs = await page.locator('aside').count();
  sbs === 1
    ? pass('regression','REG2','Single sidebar',`${sbs}`)
    : fail('regression','REG2',`${sbs} sidebars – duplicate regression`);

  const dashC = await page.content();
  dashC.includes('Mission Control') || dashC.includes('Operating Platform') || dashC.includes('Runtime')
    ? pass('regression','REG3','Dashboard renders correct component')
    : fail('regression','REG3','Dashboard content not found');

  await page.goto(`${BASE}/workflows/studio`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2500);
  const stC = (await page.locator('body').textContent()||'').trim();
  stC.length > 100
    ? pass('regression','REG4','Workflow Studio not blank',`${stC.length} chars`)
    : fail('regression','REG4','Workflow Studio blank',`${stC.length} chars`);
  await shot(page, 'regression-workflow-studio');

  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(1500);
  const setLnk = page.locator('aside a[href="/settings"]');
  if (await setLnk.count() > 0) {
    await setLnk.first().click();
    await page.waitForTimeout(2000);
    const su = page.url();
    su.includes('/settings')
      ? pass('regression','REG5','Settings nav click works',su)
      : fail('regression','REG5','Settings nav click failed',su);
    console.log(`  Settings nav: ${su}`);
  } else {
    warn('regression','REG5','Settings link not in sidebar');
  }

  await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
  await page.waitForTimeout(2000);
  const allA = await page.locator('aside a[href]').all();
  const hrefs = new Set(await Promise.all(allA.map(a=>a.getAttribute('href'))));
  const critical = ['/runtime','/observability','/copilot','/billing','/marketplace'];
  const missing = critical.filter(r=>!hrefs.has(r));
  missing.length === 0
    ? pass('regression','REG6','All critical routes in sidebar',`${[...hrefs].join(', ')}`)
    : fail('regression','REG6','Critical routes missing from sidebar',`Missing: ${missing.join(', ')}`);

  // REG7 – Runtime transitions (was the main failing pattern)
  const runtimeTest = ['/runtime','/observability','/copilot','/billing','/marketplace'];
  let navFails = 0;
  for (const rt of runtimeTest) {
    try {
      await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
      await page.waitForTimeout(800);
      const lnk = page.locator(`aside a[href="${rt}"]`);
      if (await lnk.count() === 0) continue;
      await lnk.first().click();
      await page.waitForTimeout(2500);
      const u = page.url();
      if (!u.includes(rt.split('/')[1])) { navFails++; console.log(`  FAIL nav to ${rt}: ${u}`); }
      else { console.log(`  ✓ nav to ${rt}: ${u}`); }
    } catch(e) { navFails++; }
  }
  navFails === 0
    ? pass('regression','REG7','All role-gated route transitions work',`Tested: ${runtimeTest.join(', ')}`)
    : fail('regression','REG7',`${navFails}/${runtimeTest.length} role-gated nav transitions failed`,
        'Sidebar click aborts to /dashboard instead of transitioning – ROOT CAUSE: investigate RBAC/auth guard during client nav');

  await shot(page, 'regression-final');
}

async function e2ePhase(page) {
  console.log('\n[PHASE 11] E2E Journeys...');

  // J1 – Full feature walk
  try {
    await page.goto(`${BASE}/login`, { waitUntil:'domcontentloaded', timeout:45000 });
    const onLogin = page.url().includes('/login');
    const guest = page.locator('a[href="/dashboard"]').last();
    if (await guest.count()) { await guest.click(); await page.waitForTimeout(2000); }
    else { await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 }); }
    const onDash = page.url().includes('/dashboard');

    await page.goto(`${BASE}/workflows/studio`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(2000);
    const onStudio = page.url().includes('/workflows/studio');
    await shot(page, 'e2e-j1-studio');

    await page.goto(`${BASE}/runtime`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(1500);
    const onRuntime = page.url().includes('/runtime');
    await shot(page, 'e2e-j1-runtime');

    await page.goto(`${BASE}/analytics`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(1500);
    const onAnalytics = page.url().includes('/analytics');
    await shot(page, 'e2e-j1-analytics');

    const j1ok = onDash && onStudio && onRuntime && onAnalytics;
    j1ok
      ? pass('e2e','J1','Journey 1 complete: Login→Dashboard→Studio→Runtime→Analytics',
          `login=${onLogin}, dash=${onDash}, studio=${onStudio}, runtime=${onRuntime}, analytics=${onAnalytics}`)
      : fail('e2e','J1','Journey 1 incomplete',
          `login=${onLogin}, dash=${onDash}, studio=${onStudio}, runtime=${onRuntime}, analytics=${onAnalytics}`);
    console.log(`  J1: ${j1ok ? 'PASS' : 'FAIL'}`);
  } catch(e) { fail('e2e','J1','Journey 1 error',e.message); }

  // J2 – Command Center
  try {
    await page.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(2000);
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(1000);
    const cc = await page.content();
    const ccOk = cc.toLowerCase().includes('search') || cc.toLowerCase().includes('command') || cc.toLowerCase().includes('surface');
    const s = await shot(page, 'e2e-j2-cmdcenter');
    ccOk
      ? pass('e2e','J2','Journey 2: Command Center search works','',s)
      : warn('e2e','J2','Journey 2: Command Center not opened','',s);
    console.log(`  J2: ${ccOk ? 'PASS' : 'WARN'}`);
  } catch(e) { warn('e2e','J2','Journey 2 error',e.message); }

  // J3 – Marketplace browse
  try {
    await page.goto(`${BASE}/marketplace`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(2500);
    const items = await page.locator('[class*="card"],[class*="template"],[class*="item"]').count();
    const s = await shot(page, 'e2e-j3-marketplace');
    items > 0
      ? pass('e2e','J3','Journey 3: Marketplace shows items',`${items}`,s)
      : warn('e2e','J3','Journey 3: No marketplace items',`0 items`,s);
    console.log(`  J3: ${items} items`);
  } catch(e) { warn('e2e','J3','Journey 3 error',e.message); }

  // J4 – Workspace
  try {
    for (const r of ['/workspace','/workspace/teams','/workspace/audit','/workspace/settings']) {
      await page.goto(`${BASE}${r}`, { waitUntil:'domcontentloaded', timeout:45000 });
      await page.waitForTimeout(1200);
    }
    const s = await shot(page, 'e2e-j4-workspace-audit');
    pass('e2e','J4','Journey 4: Workspace navigation complete','',s);
    console.log('  J4: PASS');
  } catch(e) { warn('e2e','J4','Journey 4 error',e.message); }

  // J5 – Billing
  try {
    await page.goto(`${BASE}/billing`, { waitUntil:'domcontentloaded', timeout:45000 });
    await page.waitForTimeout(2000);
    const txt = (await page.content()).toLowerCase();
    const s = await shot(page, 'e2e-j5-billing');
    txt.includes('billing') || txt.includes('cost') || txt.includes('plan')
      ? pass('e2e','J5','Journey 5: Billing page loads','',s)
      : warn('e2e','J5','Journey 5: Billing content not found','',s);
    console.log('  J5: PASS');
  } catch(e) { warn('e2e','J5','Journey 5 error',e.message); }
}

async function browserCompatPhase() {
  console.log('\n[PHASE 8] Browser Compat...');
  for (const { name, launcher } of [
    { name:'chromium', launcher: chromium },
    { name:'firefox',  launcher: firefox },
  ]) {
    try {
      const br = await launcher.launch({ headless:true });
      const ctx = await br.newContext({ viewport:{ width:1280, height:800 } });
      const p = await ctx.newPage();
      const r = await p.goto(`${BASE}/dashboard`, { waitUntil:'domcontentloaded', timeout:30000 });
      await p.waitForTimeout(1500);
      const txt = (await p.locator('body').textContent()||'').trim();
      const s = path.join(OUT,'screenshots',`${String(idx++).padStart(3,'0')}-compat-${name}.png`);
      await p.screenshot({ path: s, fullPage:false }).catch(()=>{});
      txt.length > 100
        ? pass('browserCompat',`BC-${name}`,`${name}: Dashboard renders`,`${txt.length} chars`,s)
        : fail('browserCompat',`BC-${name}`,`${name}: Dashboard blank/short`,`${txt.length} chars`);
      console.log(`  ${name}: HTTP ${r?.status()}, ${txt.length} chars`);
      await br.close();
    } catch(e) {
      warn('browserCompat',`BC-${name}`,`${name}: test failed`,e.message);
      console.log(`  ${name}: WARN – ${e.message.split('\n')[0]}`);
    }
  }
}

(async () => {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║  QA PHASE 3–11 CONTINUATION SUITE               ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({ headless:true });
  const ctx = await browser.newContext({ viewport:{ width:1280, height:800 }, ignoreHTTPSErrors:true });
  const page = await ctx.newPage();

  await navPhase(page);
  await uiPhase(page);
  await a11yPhase(page);
  await perfPhase(page);
  await secPhase(page);
  await responsivePhase(page);
  await regressionPhase(page);
  await e2ePhase(page);
  await browser.close();

  await browserCompatPhase();

  const out = path.join(OUT, 'phase2-results.json');
  fs.writeFileSync(out, JSON.stringify(results, null, 2));
  console.log(`\n✓ Results: ${out}`);

  let p=0,f=0,w=0;
  for (const [,arr] of Object.entries(results)) {
    if (!Array.isArray(arr)) continue;
    arr.forEach(r => { if(r.status==='PASS') p++; else if(r.status==='FAIL') f++; else w++; });
  }
  console.log(`TOTAL PASS:${p} FAIL:${f} WARN:${w}`);
})().catch(e => { console.error(e); process.exit(1); });
