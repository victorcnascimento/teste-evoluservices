const { parseBRL } = require('../utils/testData');

class SucessoPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.tela = page.locator('#tela-sucesso');
    this.total = this.tela.locator('.sucesso-total');
    this.parcelamento = this.tela.locator('.sucesso-parcelamento');
    this.cartao = this.tela.locator('.sucesso-cartao');
    this.btnNovaCompra = this.tela.getByRole('button', { name: /nova compra/i });
  }

  async obterTotalCentavos() {
    return parseBRL(await this.total.innerText());
  }
}

module.exports = { SucessoPage };
