const fs = require("fs");
const path = require("path");
const { chromium } = require("@playwright/test");

const baseUrl = process.env.POST_FIX_BASE_URL || "http://localhost:3001";
const outDir = path.join(process.cwd(), "verification-results", "post-fix");
const screenshotDir = path.join(outDir, "screenshots");

const viewports = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
  ultrawide: { width: 1920, height: 1080 }
};

const directRoutes = [
  { path: "/", expected: "Mission Control Dashboard", expectedPath: "/dashboard" },
  { path: "/dashboard", expected: "Mission Control Dashboard", expectedPath: "/dashboard" },
  { path: "/workflows/studio", expected: "Workflow Studio", expectedPath: "/workflows/studio" },
  { path: "/runtime", expected: "Runtime Operations Center", expectedPath: "/runtime" },
  { path: "/analytics", expected: "Analytics", expectedPath: "/analytics" }
];

const navRoutes = [
  { name: "Home -> Dashboard", start: "/", href: "/dashboard", expected: "Mission Control Dashboard" },
  { name: "Dashboard -> Workflow Studio", start: "/dashboard", href: "/workflows/studio", expected: "Workflow Studio" },
  { name: "Workflow Studio -> Dashboard", start: "/workflows/studio", href: "/dashboard", expected: "Mission Control Dashboard" },
  { name: "Dashboard -> Runtime", start: "/dashboard", href: "/runtime", expected: "Runtime Operations Center" },
  { name: "Dashboard -> Observability", start: "/dashboard", href: "/observability", expected: "Observability" },
  { name: "Dashboard -> Copilot", start: "/dashboard", href: "/copilot", expected: "Copilot Workspace" }
];

const refreshRoutes = [
  { path: "/dashboard", expected: "Mission Control Dashboard" },
  { path: "/workflows/studio", expected: "Workflow Studio" },
  { path: "/runtime", expected: "Runtime Operations Center" }
];

function slug(value) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
}

function classifyLogs(logs) {
  const hydrationPatterns = [/hydration/i, /did not match/i, /server html/i, /client html/i];
  const routePatterns = [/not-found/i, /route error/i, /failed to load/i, /chunk/i];
  return {
    errors: logs.filter((entry) => entry.level === "error"),
    warnings: logs.filter((entry) => entry.level === "warning" || entry.level === "warn"),
    hydration: logs.filter((entry) => hydrationPatterns.some((pattern) => pattern.test(entry.message))),
    route: logs.filter((entry) => routePatterns.some((pattern) => pattern.test(entry.message)))
  };
}

async function waitReady(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 1500 }).catch(() => {});
}

async function visibleTextCount(page, text) {
  return page.locator(`text=${text}`).count();
}

async function inspectShell(page) {
  return page.evaluate(() => {
    const appShells = document.querySelectorAll(".app-shell").length;
    const main = document.querySelector("main.app-content");
    const pageChildren = main ? Array.from(main.children).filter((node) => node.nodeType === Node.ELEMENT_NODE).length : 0;
    const missionHeadings = Array.from(document.querySelectorAll("h1,h2"))
      .filter((node) => node.textContent && node.textContent.includes("Mission Control Dashboard")).length;
    const workflowHeadings = Array.from(document.querySelectorAll("h1,h2"))
      .filter((node) => node.textContent && node.textContent.includes("Workflow Studio")).length;
    const activePageLinks = document.querySelectorAll('aside a[aria-current="page"]').length;
    const bodyText = document.body.innerText;
    return {
      appShells,
      mainExists: Boolean(main),
      pageChildren,
      missionHeadings,
      workflowHeadings,
      activePageLinks,
      title: document.title,
      url: location.href,
      bodyHasNextError: bodyText.includes("Application error") || bodyText.includes("Unhandled Runtime Error")
    };
  });
}

async function checkRoute(page, route, label, screenshotName) {
  console.log(`Checking route: ${label}`);
  await page.goto(`${baseUrl}${route.path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  const textVisible = await page.getByText(route.expected, { exact: false }).isVisible({ timeout: 10000 }).catch(() => false);
  const shell = await inspectShell(page);
  const screenshot = path.join(screenshotDir, `${screenshotName}.png`);
  await page.screenshot({ path: screenshot, fullPage: false });
  return {
    label,
    path: route.path,
    expected: route.expected,
    url: page.url(),
    expectedPath: route.expectedPath || route.path,
    textVisible,
    shell,
    screenshot
  };
}

async function run() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: viewports.desktop });
  const page = await context.newPage();
  const logs = [];
  page.on("console", (msg) => logs.push({ level: msg.type(), message: msg.text(), url: page.url() }));
  page.on("pageerror", (error) => logs.push({ level: "error", message: `pageerror: ${error.message}`, url: page.url() }));
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (!url.startsWith(baseUrl)) return;
    logs.push({ level: "error", message: `requestfailed: ${request.method()} ${url} ${request.failure()?.errorText || ""}`, url: page.url() });
  });

  const results = {
    baseUrl,
    generatedAt: new Date().toISOString(),
    navigation: [],
    directUrlAccess: [],
    refresh: [],
    shellValidation: [],
    accessibility: {},
    responsive: [],
    console: {}
  };

  for (const route of directRoutes) {
    results.directUrlAccess.push(await checkRoute(page, route, `Direct ${route.path}`, `direct-${slug(route.path || "root") || "root"}`));
  }

  for (const item of navRoutes) {
    console.log(`Checking navigation: ${item.name}`);
    await page.goto(`${baseUrl}${item.start}`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitReady(page);
    const link = page.locator(`aside a[href="${item.href}"]`);
    const linkCount = await link.count();
    let clicked = false;
    if (linkCount === 1) {
      await link.click();
      await waitReady(page);
      clicked = true;
    }
    const textVisible = await page.getByText(item.expected, { exact: false }).isVisible({ timeout: 10000 }).catch(() => false);
    const shell = await inspectShell(page);
    const screenshot = path.join(screenshotDir, `nav-${slug(item.name)}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.navigation.push({
      label: item.name,
      start: item.start,
      href: item.href,
      linkCount,
      clicked,
      expected: item.expected,
      url: page.url(),
      textVisible,
      shell,
      screenshot
    });
  }

  for (const route of refreshRoutes) {
    console.log(`Checking refresh: ${route.path}`);
    await page.goto(`${baseUrl}${route.path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitReady(page);
    await page.reload();
    await waitReady(page);
    const textVisible = await page.getByText(route.expected, { exact: false }).isVisible({ timeout: 10000 }).catch(() => false);
    const shell = await inspectShell(page);
    const screenshot = path.join(screenshotDir, `refresh-${slug(route.path)}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.refresh.push({ label: `Refresh ${route.path}`, path: route.path, expected: route.expected, url: page.url(), textVisible, shell, screenshot });
  }

  console.log("Checking shell validation");
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  results.shellValidation.push({ route: "/dashboard", shell: await inspectShell(page) });
  await page.goto(`${baseUrl}/workflows/studio`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  results.shellValidation.push({ route: "/workflows/studio", shell: await inspectShell(page) });
  await page.goto(`${baseUrl}/runtime`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  results.shellValidation.push({ route: "/runtime", shell: await inspectShell(page) });

  console.log("Checking accessibility");
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await waitReady(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const focusedBefore = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim().slice(0, 80),
    href: document.activeElement?.getAttribute("href"),
    ariaLabel: document.activeElement?.getAttribute("aria-label")
  }));
  const sidebarLinks = await page.locator("aside a").count();
  const sidebarAriaCurrent = await page.locator('aside a[aria-current="page"]').count();
  const workspaceSelectAria = await page.locator('select[aria-label="Switch workspace"]').count();
  const activeRouteLink = page.locator('aside a[href="/workflows/studio"]');
  if ((await activeRouteLink.count()) === 1) {
    await activeRouteLink.focus();
    await page.keyboard.press("Enter");
    await waitReady(page);
  }
  const focusedAfter = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim().slice(0, 80),
    href: document.activeElement?.getAttribute("href"),
    ariaLabel: document.activeElement?.getAttribute("aria-label")
  }));
  results.accessibility = {
    sidebarLinks,
    sidebarAriaCurrentOnDashboard: sidebarAriaCurrent,
    workspaceSelectAria,
    keyboardFocusBeforeRouteChange: focusedBefore,
    keyboardFocusAfterRouteChange: focusedAfter,
    workflowStudioVisibleAfterKeyboardEnter: await page.getByText("Workflow Studio", { exact: false }).isVisible({ timeout: 10000 }).catch(() => false),
    screenshot: path.join(screenshotDir, "accessibility-keyboard-route-change.png")
  };
  await page.screenshot({ path: results.accessibility.screenshot, fullPage: false });

  for (const [name, viewport] of Object.entries(viewports)) {
    console.log(`Checking responsive: ${name}`);
    await page.setViewportSize(viewport);
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitReady(page);
    const shell = await inspectShell(page);
    const screenshot = path.join(screenshotDir, `responsive-${name}.png`);
    await page.screenshot({ path: screenshot, fullPage: false });
    results.responsive.push({ name, viewport, route: "/dashboard", visible: await page.getByText("Mission Control Dashboard", { exact: false }).isVisible().catch(() => false), shell, screenshot });
  }

  results.console = classifyLogs(logs);
  results.rawConsoleLogs = logs;
  await browser.close();

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({
    baseUrl,
    directRoutes: results.directUrlAccess.length,
    navigation: results.navigation.length,
    refresh: results.refresh.length,
    shellValidation: results.shellValidation.length,
    consoleSummary: {
      errors: results.console.errors.length,
      warnings: results.console.warnings.length,
      hydration: results.console.hydration.length,
      route: results.console.route.length
    },
    resultsFile: path.join(outDir, "results.json")
  }, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
