# Testes Automatizados E2E — Checkout Evoluservices

[![Playwright E2E Tests](https://github.com/victorcnascimento/teste-evoluservices/actions/workflows/playwright.yml/badge.svg)](https://github.com/victorcnascimento/teste-evoluservices/actions/workflows/playwright.yml)

Projeto de automação de testes End-to-End (E2E) desenvolvido com **JavaScript + Playwright** para validar o fluxo de checkout da aplicação de teste:
`https://evoluservices.github.io/entrevista-qa-evo/`

## Stack escolhida

- **Linguagem:** JavaScript (Node.js)
- **Framework E2E:** [Playwright Test](https://playwright.dev/)
- **Auditoria de Acessibilidade:** `@axe-core/playwright` (WCAG 2.0 / 2.1 A e AA)
- **Padrão de organização:** Page Object Model (POM) + Custom Fixtures

### Por que JavaScript + Playwright?
- Auto-waiting nativo para elementos assíncronos e telas com tempo de processamento variável (como o overlay de carregamento de 2s a 7s da aplicação).
- Execução paralela rápida, suporte nativo a relatórios HTML, screenshots e traces em caso de falha.
- Configuração simples e direta para execução local e edição ao vivo durante a entrevista técnica.

## Estrutura do projeto

```text
.
├── .github/
│   └── workflows/
│       └── playwright.yml            # Esteira CI/CD no GitHub Actions
├── fixtures/
│   └── pages.fixture.js              # Custom Fixtures injetando Page Objects automaticamente
├── pages/
│   ├── CarrinhoPage.js        # Interações e seletores da tela de resumo/carrinho (#tela-carrinho)
│   ├── PagamentoPage.js       # Interações do formulário (#tela-pagamento), popup, loading e toasts
│   └── SucessoPage.js         # Seletores e validações da tela de venda concluída (#tela-sucesso)
├── utils/
│   └── testData.js            # Geradores dinâmicos de cartão (Luhn), CPF válido, validades e parser BRL
├── tests/
│   ├── acessibilidade.spec.js        # Auditoria automatizada WCAG com @axe-core/playwright
│   ├── checkout.spec.js              # Cenários principais E2E (sucesso, cartão vencido e recuperação)
│   ├── frete-data-driven.spec.js     # Cálculo de frete parametrizado (Data-Driven)
│   ├── navegacao-checkout.spec.js    # Controle de fluxo (cancelar popup e botão Voltar/troca de frete)
│   ├── regras-negocio.spec.js        # Parcelamento dinâmico e testes de valor-limite (Boundary Testing)
│   └── validacoes-pagamento.spec.js  # Cenários negativos de validação dos campos do formulário
├── playwright.config.js       # Configuração do Playwright (timeouts, baseURL, relatórios)
└── package.json               # Scripts e dependências do projeto
```

## Cenários cobertos

### 1. Venda concluída com sucesso (`cartão válido`)
- Valida carregamento da página, título, aviso de ambiente de teste e lista de itens sorteados no carrinho.
- Valida consistência matemática: soma dos itens igual ao subtotal e ao total inicial, frete inicialmente como `—` e botão **Finalizar** desabilitado.
- Seleciona o frete **Rápido**, valida atualização do frete, recálculo do total (`subtotal + frete`) e habilitação do botão **Finalizar**.
- Avança para a tela de **Pagamento**, valida manutenção do total e estado inicial desabilitado do botão **Pagar**.
- Preenche os campos com dados válidos (cartão gerado com algoritmo de Luhn, validade futura, CVV, CPF com dígitos verificadores válidos e parcelamento em `1x`).
- Abre o popup de confirmação, valida valor total, parcelamento e máscara dos 4 últimos dígitos do cartão (`**** XXXX`).
- Confirma o pagamento, valida exibição/ocultação do loading e a transição para a tela de **Sucesso** com total, parcelamento, cartão mascarado e botão de nova compra habilitado.

### 2. Falha na venda por cartão vencido (`validade expirada`)
- Seleciona frete **Demorado**, valida atualização do total e avança para a tela de **Pagamento**.
- Preenche os campos com dados válidos, porém informando uma data de validade no passado (`MM/AA`).
- Abre o popup de confirmação, valida resumo e confirma o envio.
- Aguarda o processamento e valida:
  - Exibição do toast de erro (`role="alert"`) com a mensagem: `"Validade do cartão incorreta. Verifique a data e tente novamente."`
  - Permanência na tela de pagamento (tela de sucesso permanece oculta).
  - Marcação visual de erro no campo de validade (classe `.invalido`) com a mensagem inline `"Cartão com validade expirada"`.
  - Botão **Pagar** volta a ficar desabilitado até que a data de validade seja alterada.

### 3. Recuperação após recusa por cartão vencido (`correção da validade`)
- Simula o usuário digitando uma data de validade vencida, recebendo a recusa no processamento (toast de erro, classe `.invalido`, erro inline e botão **Pagar** desabilitado).
- Corrige apenas o campo de validade para uma data futura e valida que o erro inline é limpo, os demais dados do formulário permanecem preservados e o botão **Pagar** volta a ficar habilitado.
- Reenvia o pagamento, valida o popup de confirmação e confirma a conclusão da venda na tela de **Sucesso**.

### 4. Validações de campos do formulário (`tests/validacoes-pagamento.spec.js`)
- **Nome do titular:** rejeita menos de 3 letras ou presença de números (`"Informe o nome do titular (mín. 3 letras)"`).
- **Número do cartão:** rejeita número que falha no algoritmo de Luhn (`"Número de cartão inválido"`).
- **Validade (formato):** rejeita mês inexistente como `13/28` (`"Validade inválida (use MM/AA)"`).
- **CVV:** rejeita menos de 3 dígitos (`"CVV inválido"`).
- **CPF:** rejeita dígitos repetidos (`111.111.111-11`) e dígitos verificadores inválidos (`"CPF inválido"`).
- **Parcelamento:** exige seleção de parcela (`"Selecione o parcelamento"`) mantendo o botão **Pagar** desabilitado.
- **Recuperação de erros inline:** valida que corrigir Nome, Número, CVV e CPF remove `.invalido`, limpa a mensagem de erro e libera o botão **Pagar**.

### 5. Navegação e controle de fluxo (`tests/navegacao-checkout.spec.js`)
- **Cancelar no popup de confirmação:** fecha o modal sem disparar cobrança/loading e preserva os dados já preenchidos no formulário.
- **Botão Voltar (`←`) e troca de frete:** retorna ao carrinho mantendo estado, altera o frete (de **Rápido** para **Retirar na loja**) e valida a atualização do total na tela de pagamento.
- **Preservação/recálculo de parcelamento ao usar Voltar:** valida que ao reduzir o frete eliminando a parcela anteriormente escolhida, o campo de parcelas reseta e bloqueia **Pagar** preservando os dados do cartão; ao escolher uma parcela compatível (`1x`) e voltar novamente, a seleção é mantida.
- **Botão "Nova compra" após sucesso:** reinicia a jornada voltando ao carrinho limpo com frete `—`, botão **Finalizar** desabilitado e nova soma consistente dos itens.

### 6. Regras de negócio e Boundary Testing (`tests/regras-negocio.spec.js`)
- **Parcelamento dinâmico (2x+ determinístico):** garante total mínimo de `R$ 200,00`, valida que a quantidade de parcelas respeita `Math.min(6, Math.floor(total / 100))` (`>= 2` opções, com texto `"sem juros"`) e conclui a compra na maior parcela disponível validando popup e tela de sucesso.
- **Fronteiras de validade:** valida que cartão vencendo no **mês/ano atual** é aprovado e cartão vencido no **mês imediatamente anterior** é recusado.
- **Variante Amex (15 dígitos) + CVV de 4 dígitos:** valida geração/formatação de cartão com 15 dígitos (Luhn) e CVV de 4 dígitos concluindo a venda com sucesso.

### 7. Cálculo de frete parametrizado — Data-Driven (`tests/frete-data-driven.spec.js`)
- Valida dinamicamente o resumo de frete, recálculo do total (`subtotal + frete`) e liberação do botão **Finalizar** para as 3 modalidades: **Rápido** (`R$ 45,00`), **Demorado** (`R$ 20,00`) e **Retirar na loja** (`R$ 0,00`).
- **Troca sequencial na mesma sessão:** alterna entre as 3 modalidades na mesma tela garantindo que o total não acumula valores de fretes anteriores.

### 8. Auditoria automatizada de acessibilidade (`tests/acessibilidade.spec.js`)
- **Tela do carrinho (`#tela-carrinho`):** valida ausência de violações WCAG (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) via `@axe-core/playwright`.
- **Tela de pagamento (`#tela-pagamento`):** monitora regressões críticas ou sérias de acessibilidade filtrando apenas `label` e `select-name`, ambas decorrentes do bug já reportado aos devs (`[BUG] Labels do formulário sem atributo "for"`).

## Pré-requisitos

- [Node.js](https://nodejs.org/) v20 ou superior
- npm (instalado junto com o Node.js)

## Instalação

```bash
npm install
npx playwright install chromium firefox
```

## Como executar os testes

Executar todos os testes em todos os projetos (`chromium`, `mobile-chrome` e `firefox`):
```bash
npm test
```

Executar em um projeto específico:
```bash
npm run test:chromium   # Desktop Chrome
npm run test:mobile     # Mobile Chrome (Pixel 5)
npm run test:firefox    # Desktop Firefox
```

Executar visualizando o navegador (modo headed):
```bash
npm run test:headed
```

Executar em câmera lenta (ex.: 400ms entre ações) no PowerShell:
```powershell
$env:SLOW_MO=400; npm run test:headed
```

Executar com a interface interativa do Playwright (UI Mode):
```bash
npm run test:ui
```

Abrir o relatório HTML após a execução:
```bash
npm run report
```

## CI/CD (GitHub Actions)

O workflow [.github/workflows/playwright.yml](.github/workflows/playwright.yml) executa automaticamente a suíte E2E no GitHub Actions em:
- `push` na branch `main`
- `pull_request` para a branch `main`
- Execução manual pela aba **Actions** (`workflow_dispatch`)

Ao final de cada execução, o relatório HTML (`playwright-report/`) é salvo como artefato por 14 dias (e, em caso de falha, `test-results/` com screenshots, vídeos e traces também é anexado).

## Organização e Gestão Kanban (Trello)

O acompanhamento das entregas, cenários descritos em **Gherkin**, melhorias futuras e bug reports encontrados durante a análise exploratória é mantido no quadro Kanban do projeto:

- **Quadro no Trello:** [Desafio Evoluservices (Kanban)](https://trello.com/b/t5jkwJnU/desafio-evoluservices)
