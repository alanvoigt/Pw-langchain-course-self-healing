import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";

const MAX_HTML_CHARS = 15_000;

/**
 * Envia o DOM para o LLM e retorna um seletor Playwright sugerido.
 */
export async function suggestSelectorFromDOM(
  brokenSelector: string,
  html: string,
  context: string
): Promise<string> {
  const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const apiKey = process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    throw new Error("Missing GOOGLE_API_KEY in environment");
  }

  const llm = new ChatGoogleGenerativeAI({
    model: modelName,
    temperature: 0,
    apiKey
  });

  const schema = z.object({
    selector: z.string().describe("Um seletor Playwright válido (CSS, role=..., text=...)")
  });

  const structured = llm.withStructuredOutput(schema);
  const htmlSnippet =
    html.length > MAX_HTML_CHARS ? html.slice(0, MAX_HTML_CHARS) + "\n...[truncado]" : html;

  const prompt = [
    "Você é um especialista em automação de testes com Playwright.",
    "",
    "O teste falhou ao usar um seletor. Analise o HTML e sugira um novo seletor que encontre o elemento correto.",
    "Sugira um seletor que já esteja no formato correto para ser incluído no código Playwright em typescript",
    "",
    "REGRAS IMPORTANTES DE SINTAXE:",
    "- Para seletores de texto: use 'text=Texto aqui' SEM aspas ao redor do texto após o =",
    "  ✅ Correto: text=Meu Seletor",
    "  ❌ Errado: text='Meu Seletor' ou text=\"Meu Seletor\"",
    "- Para seletores CSS: use normalmente, ex: #id, .class, [data-testid='value']",
    "- Para seletores de role: use role=button[name='Texto']",
    "",
    "Contexto / mensagem de erro: " + context,
    "Seletor que falhou: " + brokenSelector,
    "",
    "HTML da página:",
    htmlSnippet,
    "",
    "Retorne apenas um seletor Playwright válido, pronto para uso direto em page.locator(). Prefira seletores resilientes."
  ].join("\n");

  const result = await structured.invoke(prompt);
  return (result as { selector: string }).selector;
}
