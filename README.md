# Self-Healing Selector (Playwright + LangChain)

Fluxo **genérico**: quando um teste **falha**, o sistema verifica se a falha foi por **seletor não encontrado**. Se for:

1. Captura o DOM da página
2. Envia para o LLM (LangChain)
3. O LLM sugere um novo seletor
4. Grava em **`self-healing-report.txt`**: nome do teste, seletor que falhou e novo seletor sugerido

## Como rodar

```bash
npm i
npx playwright install --with-deps
```

Configure a chave da Gemini (para obter sugestões no relatório):

```bash
cp .env.example .env
# Edite .env e adicione: GOOGLE_API_KEY=sua-chave-aqui
```

```bash
npm test
```

## Uso genérico (qualquer teste)

Use o **fixture** que aplica o comportamento em todos os testes: importe `test` e `expect` de `./fixtures` em vez de `@playwright/test`.

```typescript
// tests/meu.spec.ts
import { test, expect } from "./fixtures";

test("minha página", async ({ page }) => {
  await page.goto("https://www.example.com/");
  await page.locator("#algum-seletor").click(); // se falhar, gera entrada no .txt
});
```

Quando esse teste falhar por timeout de locator, o fixture:

- Detecta que a falha foi por seletor
- Chama o LLM com o DOM
- Acrescenta em **`self-healing-report.txt`**:
  - Teste que falhou
  - Seletor que falhou
  - Novo seletor sugerido

## Relatório .txt

Exemplo de conteúdo de `self-healing-report.txt`:

```
---
Teste que falhou: tests/selfHealing.spec.ts > example.com - falha por seletor
Seletor que falhou: #seletor-que-nao-existe
Novo seletor sugerido: a[href="https://www.iana.org/domains/example"]
```

O diretório do relatório é o atual (`process.cwd()`). Para outro diretório: `SELF_HEALING_REPORT_DIR=pasta npm test`.

## Exemplo com example.com

O arquivo `tests/selfHealing.spec.ts` usa o fixture e inclui um teste que falha de propósito para gerar o relatório.
