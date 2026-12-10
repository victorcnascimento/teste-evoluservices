const { test: base, expect } = require('@playwright/test');
const { CarrinhoPage } = require('../pages/CarrinhoPage');
const { PagamentoPage } = require('../pages/PagamentoPage');
const { SucessoPage } = require('../pages/SucessoPage');

/**
 * Custom Fixtures que injetam os Page Objects prontos em cada cenário de teste.
 */
const test = base.extend({
  carrinho: async ({ page }, use) => {
    await use(new CarrinhoPage(page));
  },
  pagamento: async ({ page }, use) => {
    await use(new PagamentoPage(page));
  },
  sucesso: async ({ page }, use) => {
    await use(new SucessoPage(page));
  },
});

module.exports = { test, expect };
