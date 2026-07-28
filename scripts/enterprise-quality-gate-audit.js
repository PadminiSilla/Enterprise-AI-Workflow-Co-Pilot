const fs = require("fs");
const path = require("path");
const { chromium } = require("@playwright/test");

const baseUrl = process.env.AUDIT_BASE_URL || "http://localhost:3001";
const outDir = path.join(process.cwd(), "audit-results", "enterprise-quality-gate");
const screenshotDir = path.join(outDir, "screenshots");

const routes = [
  { module: "Dashboard", path: "/dashboard", expected: ["Mission Control Dashboard"] },
  { module: "Workflow Studio", path: "/workflows/studio", expected: ["Workflow Studio"] },
  { module: "Runtime", path: "/runtime", expected: ["Runtime"] },
  { module: "Observability", path: "/observability", expected: ["Observability"] },
  { module: "Copilot", path: "/copilot", expected: ["Copilot"] },
  { module: "Analytics", path: "/analytics", expected: ["Analytics"] },
  { module: "Marketplace", path: "/marketplace", expected: ["Marketplace"] },
  { module: "Billing", path: "/billing", expected: ["Billing"] },
  { module: "Settings", path: "/settings", expected: ["Settings"] },
  { module: "Marketplace Agents", path: "/marketplace/agents", expected: ["Agent"] },
  { module: "Marketplace Workflows", path: "/marketplace/workflows", expected: ["Workflow"] },
  { module: "Executions", path: "/executions", expected: ["Execution"] },
  { module: "Events", path: "/events", expected: ["Event"] },
  { module: "Traces", path: "/traces", expected: ["Trace"] },
  { module: "Memory", path: "/memory", expected: ["Memory"] },
  { module: "Approvals", path: "/approvals", expected: ["Approval"] },
  { module: "Login", path: "/login", expected: ["Sign", "Login"] }
];

const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 }
};

function slug(value) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
}

async function waitReady(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 2500 }).catch(() => {});
}

async function inspect(page) {
  return page.evaluate(() => {
    const text = document.body.innerText || "";
    const buttons = Array.from(document.querySelectorAll("button")).map((node) => node.textContent?.trim()).filter(Boolean).slice(0, 40);
    const inputs = Array.from(document.querySelectorAll("input, textarea, select")).map((node) => ({
      tag: node.tagName.toLowerCase(),
      type: node.getAttribute("type"),
      placeholder: node.getAttribute("placeholder"),
      ariaLabel: node.getAttribute("aria-label"),
      name: node.getAttribute("name"),
      id: node.getAttribute("id")
    })).slice(0, 40);
    return {
      url: location.href,
      title: document.title,
      h1: Array.from(document.querySelectorAll("h1")).map((node) => node.textContent?.trim()).filter(Boolean),
      h2: Array.from(document.querySelectorAll("h2")).map((node) => node.textContent?.trim()).filter(Boolean).slice(0, 20),
      appShells: document.querySelectorAll(".app-shell").length,
      mainExists: Boolean(document.querySelector("main.app-content")),
      mainChildren: document.querySelector("main.app-content")?.children.length || 0,
      activePageLinks: document.querySelectorAll('aside a[aria-current="page"]').length,
      sidebarLinks: document.querySelectorAll("aside a").length,
      skipLinks: Array.from(document.querySelectorAll("a")).filter((node) => /skip/i.test(node.textContent || "")).length,
      unlabeledInputs: Array.from(document.querySelectorAll("input, textarea, select")).filter((node) => {
        const id = node.getAttribute("id");
        return !node.getAttribute("aria-label") && !node.getAttribute("aria-labelledby") && !(id && document.querySelector(`label[for="${CSS.escape(id)}"]`));
      }).length,
      buttonCount: document.querySelectorAll("button").length,
      inputCount: document.querySelectorAll("input, textarea, select").length,
      buttons,
      inputs,
      hasApplicationError: text.includes("Application error") || text.includes("Unhandled Runtime Error"),
      hasLoadingText: /loading/i.test(text),
      hasEmptyText: /empty|no .*found|no .*available/i.test(text),
      hasErrorText: /error|failed|unable/i.test(text),
      bodySample: text.replace(/\s+/g, " ").slice(0, 1200)
    };
  });
}

async function run() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: viewports.desktop });
  const page = await context.newPage();
  const logs = [];
  const requests = [];

  page.on("console", (msg) => logs.push({ level: msg.type(), message: msg.text(), url: page.url() }));
  page.on("pageerror", (error) => logs.push({ level: "pageerror", message: error.message, url: page.url() }));
  page.on("requestfinished", async (request) => {
    if (!request.url().startsWith(baseUrl)) return;
    const response = await request.response().catch(() => null);
    requests.push({ method: request.method(), url: request.url(), status: response?.status() });
  });
  page.on("requestfailed", (request) => {
    if (!request.url().startsWith(baseUrl)) return;
    requests.push({ method: request.method(), url: request.url(), failed: request.failure()?.errorText || "failed" });
  });

  const results = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    routes: [],
    navigation: [],
    accessibility: {},
    responsive: [],
    timings: [],
    console: {},
    network: {}
  };

  for (const route of routes) {
    const started = Date.now();
    const response = await page.goto(`${baseUrl}${route.path}`, { waitUntil: "domcontentloaded", timeout: 45000 }).catch((error) => ({ error }));
    await waitReady(page).catch(() => {});
    const status = typeof response?.status === "function" ? response.status() : undefined;
    const info = await inspect(page);
    const expectedVisible = route.expected.some((text) => info.bodySample.toLowerCase().includes(text.toLowerCase()) || info.h1.concat(info.h2).join(" ").toLowerCase().includes(text.toLowerCase()));
    const screenshot = path.join(screenshotDir, `${slug(route.module)}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.routes.push({
      module: route.module,
      path: route.path,
      status,
      finalUrl: page.url(),
      expectedVisible,
      elapsedMs: Date.now() - started,
      screenshot,
      inspect: info
    });
  }

  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  const navTargets = ["/workflows/studio", "/runtime", "/observability", "/copilot", "/marketplace", "/billing", "/settings"];
  for (const href of navTargets) {
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitReady(page);
    const link = page.locator(`aside a[href="${href}"]`);
    const linkCount = await link.count();
    let clickError = "";
    if (linkCount === 1) {
      await link.click({ timeout: 10000 }).catch((error) => {
        clickError = error.message;
      });
      await waitReady(page).catch(() => {});
    }
    const screenshot = path.join(screenshotDir, `nav-${slug(href)}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.navigation.push({
      href,
      linkCount,
      finalUrl: page.url(),
      reachedExpectedPath: new URL(page.url()).pathname === href,
      clickError,
      inspect: await inspect(page),
      screenshot
    });
  }

  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  results.accessibility = await page.evaluate(() => ({
    activeElement: {
      tag: document.activeElement?.tagName,
      text: document.activeElement?.textContent?.trim().slice(0, 80),
      href: document.activeElement?.getAttribute("href"),
      ariaLabel: document.activeElement?.getAttribute("aria-label")
    },
    landmarks: {
      main: document.querySelectorAll("main").length,
      nav: document.querySelectorAll("nav").length,
      aside: document.querySelectorAll("aside").length
    },
    skipLinks: Array.from(document.querySelectorAll("a")).filter((node) => /skip/i.test(node.textContent || "")).length,
    unlabeledControls: Array.from(document.querySelectorAll("input, textarea, select")).filter((node) => {
      const id = node.getAttribute("id");
      return !node.getAttribute("aria-label") && !node.getAttribute("aria-labelledby") && !(id && document.querySelector(`label[for="${CSS.escape(id)}"]`));
    }).length
  }));
  results.accessibility.screenshot = path.join(screenshotDir, "accessibility-focus.png");
  await page.screenshot({ path: results.accessibility.screenshot, fullPage: false });

  for (const [name, viewport] of Object.entries(viewports)) {
    await page.setViewportSize(viewport);
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitReady(page);
    const screenshot = path.join(screenshotDir, `responsive-${name}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.responsive.push({ name, viewport, inspect: await inspect(page), screenshot });
  }

  results.console = {
    errors: logs.filter((entry) => entry.level === "error" || entry.level === "pageerror"),
    warnings: logs.filter((entry) => entry.level === "warning" || entry.level === "warn"),
    all: logs
  };
  const failedRequests = requests.filter((entry) => entry.failed || (entry.status && entry.status >= 400));
  results.network = {
    total: requests.length,
    failedOrError: failedRequests,
    failedCount: failedRequests.length
  };

  await browser.close();
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({
    generatedAt: results.generatedAt,
    routeCount: results.routes.length,
    failedRouteAssertions: results.routes.filter((route) => !route.expectedVisible || route.status >= 400).length,
    failedNavigation: results.navigation.filter((nav) => !nav.reachedExpectedPath).length,
    consoleErrors: results.console.errors.length,
    consoleWarnings: results.console.warnings.length,
    networkFailures: results.network.failedCount,
    resultsFile: path.join(outDir, "results.json")
  }, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
