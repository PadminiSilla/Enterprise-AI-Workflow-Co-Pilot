const fs = require("fs");
const path = require("path");
const { chromium } = require("@playwright/test");

const baseUrl = process.env.NAVIGATION_BASE_URL || "http://localhost:3001";
const screenshotDir = path.join(process.cwd(), "verification-results", "navigation");

async function waitReady(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 1500 }).catch(() => {});
}

async function gotoReady(page, route = "/dashboard") {
  await page.goto(`${baseUrl}${route}`, { waitUntil: "commit", timeout: 45000 });
  await page.getByText("Mission Control Dashboard", { exact: false }).waitFor({ state: "visible", timeout: 30000 });
  await waitReady(page).catch(() => {});
}

async function setStorage(page, values) {
  await page.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) {
      window.localStorage.setItem(key, value);
    }
  }, values);
}

async function run() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const browser = await chromium.launch();

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const desktopPage = await desktop.newPage();
  await setStorage(desktopPage, {
    "enterpriseConsole.sidebarCollapsed": "false",
    "enterpriseConsole.expandedNavSections": JSON.stringify(["workspace", "ai-copilot", "operations", "marketplace", "analytics", "administration"]),
    "enterpriseConsole.favoriteRoutes": JSON.stringify(["/dashboard", "/workflows/studio", "/runtime", "/copilot"])
  });
  await gotoReady(desktopPage);
  await desktopPage.screenshot({ path: path.join(screenshotDir, "after-expanded-desktop.png"), fullPage: false });

  const collapsedPage = await desktop.newPage();
  await setStorage(collapsedPage, {
    "enterpriseConsole.sidebarCollapsed": "true",
    "enterpriseConsole.favoriteRoutes": JSON.stringify(["/dashboard", "/workflows/studio", "/runtime", "/copilot"])
  });
  await gotoReady(collapsedPage);
  await collapsedPage.screenshot({ path: path.join(screenshotDir, "after-collapsed-desktop.png"), fullPage: false });

  const commandPage = await desktop.newPage();
  await gotoReady(commandPage);
  await commandPage.locator("button").filter({ hasText: "Command Center" }).click();
  const commandSearch = commandPage
    .getByPlaceholder("Search pages, commands, agents, workflows")
    .or(commandPage.getByPlaceholder("Search platform objects"));
  await commandSearch.fill("runtime");
  await commandPage.screenshot({ path: path.join(screenshotDir, "after-command-center-results.png"), fullPage: false });

  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  const tabletPage = await tablet.newPage();
  await gotoReady(tabletPage);
  await tabletPage.screenshot({ path: path.join(screenshotDir, "after-tablet.png"), fullPage: false });

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await gotoReady(mobilePage);
  await mobilePage.getByRole("button", { name: "Open navigation menu" }).click();
  await mobilePage.screenshot({ path: path.join(screenshotDir, "after-mobile-drawer.png"), fullPage: false });

  await browser.close();
  console.log(JSON.stringify({ screenshotDir }, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
