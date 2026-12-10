const { test, expect } = require('../fixtures/pages.fixture');

const modalidadesFrete = [
  { nome: 'Rápido', esperadoCentavos: 4500 },
  { nome: 'Demorado', esperadoCentavos: 2000 },
  { nome: 'Retirar na loja', esperadoCentavos: 0 },
];

test.describe('Cálculo de frete parametrizado (Data-Driven)', () => {
  for (const { nome, esperadoCentavos } of modalidadesFrete) {
    test(`deve recalcular o total corretamente ao selecionar o frete "${nome}"`, async ({
      carrinho,
    }) => {
      await carrinho.acessar();
      await expect(carrinho.tela).toBeVisible();
      await expect(carrinho.btnFinalizar).toBeDisabled();

      const subtotalCentavos = await carrinho.obterSubtotalCentavos();
      const freteCentavos = await carrinho.selecionarFrete(nome);

      expect(freteCentavos).toBe(esperadoCentavos);
      expect(await carrinho.obterFreteResumoCentavos()).toBe(esperadoCentavos);
      expect(await carrinho.obterTotalCentavos()).toBe(subtotalCentavos + esperadoCentavos);
      await expect(carrinho.btnFinalizar).toBeEnabled();
    });
  }
});
