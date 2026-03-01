import { test, expect } from "./fixtures";

test("example.com - seletor que funciona", async ({ page }) => {
  await page.goto("https://www.example.com/");
  await expect(page.locator("h1")).toContainText("Example Domain");
});

test("example.com - falha por seletor (gera relatório .txt)", async ({ page }) => {
  await page.goto("https://www.example.com/");
  // Seletor que não existe: ao falhar, o fixture chama o LLM e grava em self-healing-report.txt
  await page.locator("roleghghg=link[name='Learn more']").click({ timeout: 2000 });
});
