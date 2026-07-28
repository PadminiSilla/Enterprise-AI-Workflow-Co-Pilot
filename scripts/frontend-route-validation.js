const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("@playwright/test");

const routes = ["/", "/workspace", "/copilot", "/marketplace", "/observability", "/runtime"];
const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
const outputDir = path.resolve(__dirname, "..", "verification-results", "frontend");

function safeName(route) {
  return route === "/" ? "root" : route.replace(/^\//, "").replace(/[^\w-]+/g, "-");
}

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const consoleLogs = [];
    const pageErrors = [];
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) {
        consoleLogs.push({ type: message.type(), text: message.text() });
      }
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const url = `${baseUrl}${route}`;
    let status = null;
    let ok = false;
    let title = "";
    let screenshot = "";
    let error = "";

    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      status = response ? response.status() : null;
      title = await page.title();
      screenshot = path.join(outputDir, `${safeName(route)}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      ok = !!response && response.ok() && pageErrors.length === 0;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      await page.close();
    }

    results.push({
      route,
      url,
      status,
      ok,
      title,
      screenshot: screenshot ? path.relative(path.resolve(__dirname, ".."), screenshot) : "",
      consoleLogs,
      pageErrors,
      error
    });
  }

  await browser.close();
  const reportPath = path.join(outputDir, "route-validation.json");
  fs.writeFileSync(reportPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2)}\n`);
  console.log(JSON.stringify({ reportPath, results }, null, 2));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
