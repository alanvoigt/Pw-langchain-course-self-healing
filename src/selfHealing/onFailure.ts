import type { Page } from "@playwright/test";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { suggestSelectorFromDOM } from "./llm";

const REPORT_FILENAME = "self-healing-report.txt";

/** Objeto com mensagem de erro (compatível com Error e TestInfoError do Playwright). */
type TestError = { message?: string };

/** Indica se a falha do teste foi por seletor (elemento não encontrado / timeout de locator). */
export function isSelectorError(error: TestError | undefined): boolean {
  const msg = error?.message;
  if (!msg) return false;
  return (
    /Timeout.*exceeded/i.test(msg) ||
    /Locator\./i.test(msg) ||
    /waiting for locator/i.test(msg) ||
    /waiting for selector/i.test(msg) ||
    /locator.*resolved to/i.test(msg)
  );
}

/** Extrai o seletor da mensagem de erro do Playwright quando possível. */
export function extractSelectorFromError(error: TestError | undefined): string | null {
  const msg = error?.message;
  if (!msg) return null;
  // "waiting for locator('...')" ou "waiting for locator(\"...\")" ou "selector \"...\""
  const locatorMatch = msg.match(/waiting for locator\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/i);
  if (locatorMatch) return locatorMatch[1].trim();
  const selectorMatch = msg.match(/selector\s+['"`]([^'"`]+)['"`]/i);
  if (selectorMatch) return selectorMatch[1].trim();
  const locatorShort = msg.match(/locator\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/i);
  if (locatorShort) return locatorShort[1].trim();
  return null;
}

/** Nome do teste para exibição (arquivo + título). */
export function getTestDisplayName(titlePath: string[]): string {
  return titlePath.filter(Boolean).join(" > ") || "Teste";
}

/**
 * Chamado quando um teste falha. Se a falha for por seletor, envia o DOM ao LLM,
 * obtém um novo seletor e grava no arquivo .txt.
 */
export async function onTestFailure(
  page: Page,
  testDisplayName: string,
  error: TestError | undefined,
  outputDir: string = "."
): Promise<void> {
  if (!error || !isSelectorError(error)) return;

  const failedSelector = extractSelectorFromError(error) ?? "(seletor não extraído)";
  const errorMessage = error.message ?? "";
  let suggestedSelector = "";

  try {
    if (!process.env.GOOGLE_API_KEY) {
      suggestedSelector = "(configure GOOGLE_API_KEY para obter sugestão)";
    } else {
      const html = await page.content().catch(() => "");
      if (!html) suggestedSelector = "(não foi possível obter o DOM)";
      else suggestedSelector = await suggestSelectorFromDOM(failedSelector, html, errorMessage);
    }
  } catch (e) {
    suggestedSelector = `(erro ao chamar LLM: ${(e as Error).message})`;
  }

  const reportPath = path.join(outputDir, REPORT_FILENAME);
  const block = [
    "---",
    `Teste que falhou: ${testDisplayName}`,
    `Seletor que falhou: ${failedSelector}`,
    `Novo seletor sugerido: ${suggestedSelector}`,
    ""
  ].join("\n");

  await fs.mkdir(path.dirname(reportPath), { recursive: true });
  await fs.appendFile(reportPath, block, "utf8");
}

export { REPORT_FILENAME };
