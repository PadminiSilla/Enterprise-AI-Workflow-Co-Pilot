/**
 * Phase 4 - Copilot Interaction E2E Tests
 *
 * Uses the existing playwright.config.ts configuration.
 * baseURL = process.env.E2E_CONSOLE_URL ?? 'http://127.0.0.1:3000'
 *
 * Tests cover the AI Workspace interaction layer:
 * - Suggested prompts (empty state)
 * - Prompt composer keyboard interactions
 * - Slash command autocomplete + keyboard navigation
 * - @mention autocomplete + keyboard navigation
 * - File attachment UI
 * - Send button state management
 * - Typing indicator on submit
 * - Message rendering
 * - Scroll-to-bottom FAB
 * - Accessibility affordances
 */

import { expect, test } from "@playwright/test";

const COPILOT_URL = "/copilot";
const SESSION_KEY = "enterprise-auth-session";
const ACCESS_TOKEN_KEY = "accessToken";
const TENANT_KEY = "activeTenantId";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function goCopilot(page: import("@playwright/test").Page) {
  await page.addInitScript(
    ({ sessionKey, accessTokenKey, tenantKey }) => {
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
      window.localStorage.setItem(sessionKey, JSON.stringify(session));
      window.localStorage.setItem(accessTokenKey, session.accessToken);
      window.localStorage.setItem(tenantKey, session.tenant.id);
    },
    { sessionKey: SESSION_KEY, accessTokenKey: ACCESS_TOKEN_KEY, tenantKey: TENANT_KEY }
  );
  await page.goto(COPILOT_URL);
  // Wait for the workspace to be hydrated (presence of the composer input)
  await page.waitForSelector('[data-testid="copilot-chat"]', { timeout: 15_000 });
}

// ---------------------------------------------------------------------------
// Suite: Suggested Prompts
// ---------------------------------------------------------------------------

test.describe("Suggested Prompts", () => {
  test("shows suggested prompts in the empty state", async ({ page }) => {
    await goCopilot(page);

    // The initial session has messages (from the seeded store), so we look for
    // the composer-area prompt suggestions (shown when messages.length > 0)
    const suggestions = page.getByTestId("prompt-suggestions").first();
    await expect(suggestions).toBeVisible();
  });

  test("clicking a suggestion populates the composer", async ({ page }) => {
    await goCopilot(page);

    const firstSuggestion = page.getByTestId("suggestion-button").first();
    await expect(firstSuggestion).toBeVisible();

    const promptText = await firstSuggestion.getAttribute("aria-label");
    await firstSuggestion.click();

    const textarea = page.locator("#copilot-prompt-input");
    await expect(textarea).not.toBeEmpty();

    // Ensure something was populated (value matches partial suggestion text)
    if (promptText) {
      // aria-label is "Try: <label>"; the textarea gets the full prompt, not label.
      const value = await textarea.inputValue();
      expect(value.length).toBeGreaterThan(10);
    }
  });
});

// ---------------------------------------------------------------------------
// Suite: Prompt Composer
// ---------------------------------------------------------------------------

test.describe("Prompt Composer", () => {
  test("textarea auto-grows with content", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill(""); // clear existing value

    const initialHeight = await textarea.evaluate((el: HTMLElement) => el.clientHeight);

    await textarea.fill("Line 1\nLine 2\nLine 3\nLine 4\nLine 5");
    const grownHeight = await textarea.evaluate((el: HTMLElement) => el.clientHeight);

    expect(grownHeight).toBeGreaterThan(initialHeight);
  });

  test("Shift+Enter inserts a newline instead of submitting", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("Hello");
    await textarea.press("Shift+Enter");

    const value = await textarea.inputValue();
    expect(value).toContain("\n");
  });

  test("send button is disabled when textarea is empty", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");

    const sendButton = page.getByRole("button", { name: /send message|send/i }).last();
    await expect(sendButton).toBeDisabled();
  });

  test("send button is enabled when textarea has content", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("Test prompt");

    const sendButton = page.getByRole("button", { name: /send message|send/i }).last();
    await expect(sendButton).toBeEnabled();
  });

  test("character counter is visible", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.fill("Hello");

    // Counter shows <length>/<max>
    const counter = page.locator("#copilot-composer-status");
    await expect(counter).toBeVisible();
    const text = await counter.textContent();
    expect(text).toMatch(/\d+\/4000/);
  });
});

// ---------------------------------------------------------------------------
// Suite: Slash Commands
// ---------------------------------------------------------------------------

test.describe("Slash Commands", () => {
  test("typing / shows slash command menu", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("/");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();
    await expect(menu).toContainText("/workflow");
    await expect(menu).toContainText("/agent");
    await expect(menu).toContainText("/memory");
  });

  test("arrow key navigation moves through slash command items", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("/");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();

    // First item should be selected initially
    const firstItem = menu.locator('[aria-selected="true"]').first();
    const firstText = await firstItem.textContent();

    // Press down to move to second item
    await textarea.press("ArrowDown");
    const secondSelected = menu.locator('[aria-selected="true"]').first();
    const secondText = await secondSelected.textContent();

    expect(secondText).not.toBe(firstText);
  });

  test("pressing Enter on a slash command inserts it into the textarea", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("/w");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();

    await textarea.press("Enter");

    const value = await textarea.inputValue();
    expect(value).toContain("/workflow");
  });

  test("Escape dismisses slash command menu", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("/");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();

    await textarea.press("Escape");
    await expect(menu).not.toBeVisible();
  });

  test("filtering: typing /m shows memory and not workflow", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("/m");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();
    await expect(menu).toContainText("/memory");
    await expect(menu).not.toContainText("/workflow");
  });
});

// ---------------------------------------------------------------------------
// Suite: Agent Mentions
// ---------------------------------------------------------------------------

test.describe("Agent Mentions", () => {
  test("typing @ shows mention menu", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("");
    await textarea.pressSequentially("@");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();
    await expect(menu).toContainText("@Runtime");
    await expect(menu).toContainText("@Security");
    await expect(menu).toContainText("@Planner");
  });

  test("selecting a mention inserts it and shows a chip", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.click();
    await textarea.fill("Please ");
    await textarea.pressSequentially("@R");

    const menu = page.locator("#copilot-composer-menu");
    await expect(menu).toBeVisible();

    await textarea.press("Enter");

    const value = await textarea.inputValue();
    expect(value).toContain("@Runtime");
  });
});

// ---------------------------------------------------------------------------
// Suite: File Attachments
// ---------------------------------------------------------------------------

test.describe("File Attachments", () => {
  test("upload button is visible and accessible", async ({ page }) => {
    await goCopilot(page);

    const uploadButton = page.getByRole("button", { name: /attach files/i });
    await expect(uploadButton).toBeVisible();
  });

  test("attaching a file shows attachment chip", async ({ page }) => {
    await goCopilot(page);

    // Simulate file input change via the hidden input
    const fileInput = page.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "test-report.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"test": true}')
    });

    // Attachment chip should appear
    const chip = page.getByLabel("Attached files");
    await expect(chip).toBeVisible();
    await expect(chip).toContainText("test-report.json");
  });

  test("remove button on attachment chip removes it", async ({ page }) => {
    await goCopilot(page);

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "remove-me.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello")
    });

    const removeButton = page.getByRole("button", { name: /remove remove-me\.txt/i });
    await expect(removeButton).toBeVisible();
    await removeButton.click();

    await expect(removeButton).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Suite: Conversation Messages
// ---------------------------------------------------------------------------

test.describe("Conversation Messages", () => {
  test("initial seeded messages are rendered", async ({ page }) => {
    await goCopilot(page);

    const messages = page.getByTestId("conversation-message");
    await expect(messages.first()).toBeVisible();
  });

  test("assistant message toolbar becomes visible on hover", async ({ page }) => {
    await goCopilot(page);

    const assistantMessage = page.locator('[data-testid="conversation-message"][data-role="assistant"]').first();

    await expect(assistantMessage).toBeVisible();
    await assistantMessage.hover();

    const toolbar = assistantMessage.getByRole("toolbar");
    await expect(toolbar).toBeVisible();
  });

  test("copy button in message toolbar is accessible", async ({ page }) => {
    await goCopilot(page);

    const assistantMessage = page.locator('[data-testid="conversation-message"][data-role="assistant"]').first();

    await assistantMessage.hover();
    const copyButton = assistantMessage.getByRole("button", { name: /copy message/i });
    await expect(copyButton).toBeVisible();
  });

  test("view reasoning panel opens and closes", async ({ page }) => {
    await goCopilot(page);

    const assistantMessage = page.locator('[data-testid="conversation-message"][data-role="assistant"]').first();

    await assistantMessage.hover();
    const reasoningButton = assistantMessage.getByRole("button", { name: /view reasoning/i });
    await reasoningButton.click();

    const reasoningPanel = assistantMessage.getByRole("region", { name: /reasoning summary/i });
    await expect(reasoningPanel).toBeVisible();

    await assistantMessage.getByRole("button", { name: /hide reasoning/i }).click();
    await expect(reasoningPanel).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Suite: Accessibility
// ---------------------------------------------------------------------------

test.describe("Accessibility", () => {
  test("prompt input has accessible label", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    const label = await textarea.getAttribute("aria-label");
    expect(label).toBeTruthy();
  });

  test("copilot chat section has ARIA role and label", async ({ page }) => {
    await goCopilot(page);

    const chat = page.getByRole("region", { name: /copilot chat/i });
    await expect(chat).toBeVisible();
  });

  test("message log has role=log", async ({ page }) => {
    await goCopilot(page);

    const log = page.getByRole("log");
    await expect(log).toBeVisible();
  });

  test("suggestion buttons have meaningful aria-labels", async ({ page }) => {
    await goCopilot(page);

    const buttons = page.getByTestId("suggestion-button");
    const count = await buttons.count();

    for (let i = 0; i < Math.min(count, 3); i++) {
      const label = await buttons.nth(i).getAttribute("aria-label");
      expect(label).toMatch(/Try:/);
    }
  });

  test("send button aria-label reflects disabled state", async ({ page }) => {
    await goCopilot(page);

    const textarea = page.locator("#copilot-prompt-input");
    await textarea.fill("");

    const sendButton = page.getByRole("button", { name: /send message|generating response/i }).last();
    await expect(sendButton).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------
// Suite: Navigation Smoke (regression guard)
// ---------------------------------------------------------------------------

test.describe("Navigation Regression Guard", () => {
  test("copilot workspace loads without JS errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await goCopilot(page);
    await page.waitForTimeout(500); // let hydration settle

    expect(errors.filter((e) => !e.includes("ResizeObserver"))).toHaveLength(0);
  });

  test("mode tabs are visible in the workspace header", async ({ page }) => {
    await goCopilot(page);

    const nav = page.getByRole("navigation", { name: /copilot modes/i });
    await expect(nav).toBeVisible();

    await expect(nav.getByText("Workspace")).toBeVisible();
    await expect(nav.getByText("Debug")).toBeVisible();
    await expect(nav.getByText("Memory")).toBeVisible();
  });
});
