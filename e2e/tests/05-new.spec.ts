import { expect, test } from "@playwright/test"

// The typewriter redesign (new.bulbashenko.com serves this page as its home). Server-rendered and kept out of search.
// Only the markup is checked: the keys stay hidden while the machine comes up, which is slow without a GPU.
test("the redesign page renders", async ({ page }) => {
  const response = await page.goto("/new")
  expect(response?.status()).toBe(200)
  await expect(page.locator("nav.face button", { hasText: /^blog$/ })).toBeAttached()
  await expect(page.locator("main.view h1")).not.toBeEmpty()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
})
