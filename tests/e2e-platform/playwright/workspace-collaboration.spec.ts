import { expect, test, type Page } from "@playwright/test";

async function seedSession(page: Page) {
  await page.addInitScript(() => {
    const session = {
      accessToken: "e2e.local-session",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      remember: true,
      tenant: { id: "tenant-acme", name: "Acme Enterprise", slug: "acme" },
      user: {
        id: "e2e-user",
        email: "platform.admin@example.com",
        name: "Platform Admin",
        role: "Platform Administrator",
        organization: "Acme Enterprise",
        roles: ["admin", "operator", "copilot:user"]
      }
    };
    window.localStorage.setItem("enterprise-auth-session", JSON.stringify(session));
    window.localStorage.setItem("accessToken", session.accessToken);
    window.localStorage.setItem("activeTenantId", session.tenant.id);
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Phase 5 collaborative workspace", () => {
  test.beforeEach(async ({ page }) => {
    await seedSession(page);
  });

  test("workspace home shows projects, conversations, activity, notifications, and shared work", async ({ page }) => {
    await page.goto("/workspace");
    await expect(page.getByTestId("workspace-management-platform")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent Projects" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Active Conversations" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Activity Feed" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Notification Center" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shared Work" })).toBeVisible();
  });

  test("projects can be created, edited, favorited, searched, filtered, and archived", async ({ page }) => {
    await page.goto("/workspace/projects");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("dialog", { name: "Create project" })).toBeVisible();
    await page.getByLabel("Name").fill("Revenue Operations AI");
    await page.getByLabel("Description").fill("Shared AI workspace for revenue automation.");
    await page.getByLabel("Tags").fill("revenue, ai");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByText("Revenue Operations AI")).toBeVisible();

    await page.getByRole("button", { name: /Favorite Revenue Operations AI/ }).click();
    await expect(page.getByLabel("Favorite project")).toBeVisible();
    await page.getByPlaceholder("Search projects").fill("revenue");
    await expect(page.getByTestId("project-card")).toHaveCount(1);
    await page.getByRole("button", { name: /Edit Revenue Operations AI/ }).click();
    await page.getByLabel("Description").fill("Updated shared AI workspace for revenue automation.");
    await page.getByRole("button", { name: "Save project" }).click();
    await expect(page.getByText("Updated shared AI workspace")).toBeVisible();
    await page.getByRole("button", { name: /Archive Revenue Operations AI/ }).click();
    await expect(page.getByText("archived")).toBeVisible();
  });

  test("teams support invite, role change, removal, sessions, and activity", async ({ page }) => {
    await page.goto("/workspace/teams");
    await page.getByLabel("Invite member by email").fill("new.member@acme.example");
    await page.getByRole("button", { name: /Invite/ }).click();
    await expect(page.getByText("new.member@acme.example")).toBeVisible();
    await page.getByLabel(/Change role for new member/).selectOption("SRE");
    await expect(page.getByLabel(/Change role for new member/)).toHaveValue("SRE");
    await expect(page.getByText("active sessions")).toBeVisible();
    await page.getByRole("button", { name: /Remove new member/ }).click();
    await expect(page.getByText("new.member@acme.example")).not.toBeVisible();
  });

  test("notifications, settings, and audit log expose enterprise controls", async ({ page }) => {
    await page.goto("/workspace/organizations");
    await expect(page.getByRole("heading", { name: "Notification Center" })).toBeVisible();
    await page.getByRole("button", { name: "Mark all read" }).click();
    await expect(page.getByText("AI recommendation")).toBeVisible();

    await page.goto("/workspace/settings");
    await page.getByRole("button", { name: "Security" }).click();
    await expect(page.getByRole("heading", { name: "Security" })).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();

    await page.goto("/workspace/audit");
    await expect(page.getByRole("table")).toBeVisible();
    await page.getByPlaceholder("Search audit log").fill("api-key");
    await expect(page.getByText("api-key.rotated")).toBeVisible();
    await expect(page.getByRole("button", { name: /Export/ })).toBeVisible();
  });

  test("workspace pages avoid horizontal overflow on desktop, tablet, and mobile", async ({ page }) => {
    for (const viewport of [
      { width: 1440, height: 960 },
      { width: 834, height: 1112 },
      { width: 390, height: 844 }
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/workspace");
      await expect(page.getByTestId("workspace-management-platform")).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });
});
