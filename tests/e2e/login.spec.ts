import { test, expect } from "@playwright/test";

test.describe("Clinician Login Flow", () => {
  test("displays login page with email and password fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("shows validation error on empty form submission", async ({ page }) => {
    await page.goto("/login");
    await page.locator('button[type="submit"]').click();
    await expect(page.locator("text=required")).toBeVisible({ timeout: 5000 });
  });

  test("shows error for invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.locator('input[type="email"]').fill("nonexistent@test.com");
    await page.locator('input[type="password"]').fill("wrongpassword123");
    await page.locator('button[type="submit"]').click();
    await expect(page.locator("text=Invalid")).toBeVisible({ timeout: 10000 });
  });

  test("does not offer a Quick Demo sign-in button and blocks failed login", async ({ page }) => {
    await page.route("**/api/auth/login", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ message: "Invalid email or password" }),
      }),
    );

    await page.goto("/login");
    await expect(page.getByText(/Quick Demo/i)).toHaveCount(0);

    await page.locator('input[type="email"]').fill("admin@clinical-insight-engine.dev");
    await page.locator('input[type="password"]').fill("admin123");
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible({ timeout: 5000 });
  });

  test("ignores forged localStorage.dev_mock_user when backend returns 401", async ({ page }) => {
    await page.route("**/api/auth/me", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ message: "Unauthorized" }),
      }),
    );

    await page.addInitScript(() => {
      window.localStorage.setItem(
        "dev_mock_user",
        JSON.stringify({ email: "forged@example.com", name: "Forged", role: "ADMIN" }),
      );
    });

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("navigates to forgot password page", async ({ page }) => {
    await page.goto("/login");
    await page.locator("text=Forgot").click();
    await expect(page).toHaveURL(/forgot-password/);
  });
});
