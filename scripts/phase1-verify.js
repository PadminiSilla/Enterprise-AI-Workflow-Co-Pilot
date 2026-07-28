/**
 * Phase 1 Verification Script — simplified with auth bypass
 */
const { chromium } = require("@playwright/test");
const path = require("path");

const SCREENSHOT_DIR = "C:/Users/silla/.gemini/antigravity/brain/c372dfec-c01b-4998-b120-889b743ecedd/screenshots";
const BASE_URL = "http://localhost:3000";

async function shot(page, name) {
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage: false });
  console.log("✓", name);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    storageState: undefined
  });

  // Set mock auth token so the app thinks we're logged in
  await context.addInitScript(() => {
    window.localStorage.setItem("accessToken", "mock-token-phase1-verify");
    window.localStorage.setItem("activeTenantId", "tenant-acme");
  });

  const page = await context.newPage();

  try {
    // 1. Desktop dashboard
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL + "/dashboard", { timeout: 30000, waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    await shot(page, "p1-01-desktop-dashboard-expanded.png");

    const url = page.url();
    console.log("  URL:", url);

    // Count nav accordion buttons
    const navButtons = await page.locator("nav[aria-label='Primary navigation'] > div > div > button").count();
    console.log("  Nav section buttons:", navButtons);

    // Sidebar width via JS
    const sidebarWidth = await page.evaluate(() => {
      const aside = document.querySelector("aside");
      return aside ? aside.getBoundingClientRect().width : null;
    });
    console.log("  Sidebar width:", sidebarWidth ? sidebarWidth + "px" : "no aside found");

    // aria-current
    const ariaCurrentCount = await page.locator("[aria-current='page']").count();
    console.log("  aria-current=page count:", ariaCurrentCount);

    // Favorites section
    const favSection = await page.locator("text=Favorites").count();
    console.log("  Favorites section visible:", favSection > 0);

    // 2. Workspace expanded
    const workspaceBtn = page.locator("nav button").filter({ hasText: /^Workspace$/ }).first();
    const wsBtnCount = await workspaceBtn.count();
    console.log("  Workspace button found:", wsBtnCount);
    if (wsBtnCount > 0) {
      await workspaceBtn.click();
      await page.waitForTimeout(600);
    }
    await shot(page, "p1-02-workspace-expanded.png");

    // 3. AI Copilot expanded
    const copilotBtn = page.locator("nav button").filter({ hasText: /^AI Copilot$/ }).first();
    if (await copilotBtn.count() > 0) {
      await copilotBtn.click();
      await page.waitForTimeout(600);
    }
    await shot(page, "p1-03-copilot-expanded.png");

    // 4. Collapse sidebar
    const collapseBtn = page.locator("button", { hasText: "Collapse" }).first();
    const collapseBtnCount = await collapseBtn.count();
    console.log("  Collapse button found:", collapseBtnCount);
    if (collapseBtnCount > 0) {
      await collapseBtn.click();
      await page.waitForTimeout(700);
    }
    await shot(page, "p1-04-sidebar-collapsed.png");
    const collapsedWidth = await page.evaluate(() => {
      const aside = document.querySelector("aside");
      return aside ? aside.getBoundingClientRect().width : null;
    });
    console.log("  Collapsed sidebar width:", collapsedWidth ? collapsedWidth + "px" : "no aside");

    // 5. Re-expand sidebar
    const expandBtn = page.locator("aside button[aria-label='Expand sidebar']").first();
    if (await expandBtn.count() > 0) {
      await expandBtn.click();
      await page.waitForTimeout(700);
    }
    await shot(page, "p1-05-sidebar-expanded-restored.png");

    // 6. Tablet (768×1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(400);
    await shot(page, "p1-06-tablet-768.png");
    const hamburgerCount = await page.locator("button[aria-label='Open navigation menu']").count();
    console.log("  Hamburger button at 768px:", hamburgerCount > 0);

    // 7. Mobile (375×812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(400);
    await shot(page, "p1-07-mobile-375.png");
    const mobileOverflow = await page.evaluate(() => document.body.scrollWidth > document.body.clientWidth);
    console.log("  Mobile horizontal overflow:", mobileOverflow);

    // 8. Mobile drawer
    const hamburger = page.locator("button[aria-label='Open navigation menu']").first();
    if (await hamburger.count() > 0) {
      await hamburger.click();
      await page.waitForTimeout(700);
      await shot(page, "p1-08-mobile-drawer.png");
      const drawerCount = await page.locator("[role='dialog']").count();
      console.log("  Mobile drawer (role=dialog):", drawerCount > 0);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
    }

    // 9. Breadcrumbs — executions
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL + "/executions", { timeout: 20000, waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    await shot(page, "p1-09-breadcrumbs-executions.png");
    const bc9 = await page.evaluate(() => {
      const nav = document.querySelector("nav[aria-label='Breadcrumb']");
      return nav ? nav.textContent : "not found";
    });
    console.log("  Breadcrumb /executions:", bc9?.replace(/\s+/g, " ").trim());

    // 10. Breadcrumbs — workspace/audit
    await page.goto(BASE_URL + "/workspace/audit", { timeout: 20000, waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    await shot(page, "p1-10-breadcrumbs-audit.png");
    const bc10 = await page.evaluate(() => {
      const nav = document.querySelector("nav[aria-label='Breadcrumb']");
      return nav ? nav.textContent : "not found";
    });
    console.log("  Breadcrumb /workspace/audit:", bc10?.replace(/\s+/g, " ").trim());

    // 11. Favorites interaction
    await page.goto(BASE_URL + "/dashboard", { timeout: 20000, waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    // Expand Operations to reveal child items
    const opsBtn = page.locator("nav button").filter({ hasText: /^Operations$/ }).first();
    if (await opsBtn.count() > 0) {
      await opsBtn.click();
      await page.waitForTimeout(500);
    }
    // Hover Runtime child link to reveal star
    const runtimeLink = page.locator("nav a[href='/runtime']").first();
    if (await runtimeLink.count() > 0) {
      await runtimeLink.hover();
      await page.waitForTimeout(300);
    }
    await shot(page, "p1-11-favorites.png");
    const favSectionVisible = await page.locator("nav p").filter({ hasText: /Favorites/i }).count();
    console.log("  Favorites section:", favSectionVisible > 0 ? "VISIBLE" : "hidden (no pins yet)");

    // 12. Advanced section default state
    const advBtn = page.locator("nav button").filter({ hasText: /^Advanced$/ }).first();
    if (await advBtn.count() > 0) {
      const advExpanded = await advBtn.getAttribute("aria-expanded");
      console.log("  Advanced section aria-expanded:", advExpanded);
    }

    console.log("\n=== VERIFICATION COMPLETE ===\n");
    console.log("All screenshots saved to:", SCREENSHOT_DIR);

  } catch (err) {
    console.error("FATAL:", err.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

main();
