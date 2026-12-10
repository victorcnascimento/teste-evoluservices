const { test, expect } = require('../fixtures/pages.fixture');
const { AxeBuilder } = require('@axe-core/playwright');

/**
 * Executa auditoria WCAG com axe-core em um seletor específico e valida ausência
 * de violações críticas/sérias (permitindo excluir apenas regras já reportadas).
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').TestInfo} testInfo
 * @param {{ seletor: string, regrasIgnoradas?: string[] }} opcoes
 */
async function validarAcessibilidade(page, testInfo, { seletor, regrasIgnoradas = [] }) {
  let builder = new AxeBuilder({ page })
    .include(seletor)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);

  if (regrasIgnoradas.length > 0) {
    builder = builder.disableRules(regrasIgnoradas);
  }

  const resultados = await builder.analyze();

  if (resultados.violations.length > 0) {
    await testInfo.attach(`axe-violations-${seletor.replace('#', '')}`, {
      body: JSON.stringify(resultados.violations, null, 2),
      contentType: 'application/json',
    });
  }

  const graves = resultados.violations.filter((v) =>
    ['critical', 'serious'].includes(v.impact)
  );

  expect(
    graves,
    `Violações críticas/sérias encontradas em ${seletor}: ${graves.map((v) => `${v.id} (${v.impact})`).join(', ')}`
  ).toEqual([]);

  return resultados;
}

test.describe('Auditoria automatizada de acessibilidade (WCAG / axe-core)', () => {
  test('não deve possuir violações de acessibilidade críticas ou sérias na tela do carrinho', async ({
    page,
    carrinho,
  }, testInfo) => {
    await carrinho.acessar();
    await expect(carrinho.tela).toBeVisible();

    const resultados = await validarAcessibilidade(page, testInfo, {
      seletor: '#tela-carrinho',
    });

    expect(resultados.violations).toEqual([]);
  });

  test('não deve possuir violações críticas ou sérias adicionais na tela de pagamento (além do bug de labels sem "for")', async ({
    page,
    carrinho,
    pagamento,
  }, testInfo) => {
    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    // As regras `label` (inputs) e `select-name` (select parcelas) decorrem do mesmo bug
    // já registrado no Trello: [BUG] Labels do formulário sem atributo "for".
    await validarAcessibilidade(page, testInfo, {
      seletor: '#tela-pagamento',
      regrasIgnoradas: ['label', 'select-name'],
    });
  });
});
