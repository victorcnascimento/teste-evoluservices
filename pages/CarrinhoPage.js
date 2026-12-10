const { parseBRL } = require('../utils/testData');

class CarrinhoPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.tela = page.locator('#tela-carrinho');
    this.avisoTeste = this.tela.locator('.aviso-teste');
    this.titulo = this.tela.getByRole('heading', { level: 1 });
    this.itens = this.tela.locator('.lista-itens .item');
    this.precosItens = this.tela.locator('.lista-itens .item-preco');
    this.subtotal = this.tela.locator('.valor-subtotal');
    this.freteResumo = this.tela.locator('.valor-frete');
    this.total = page.locator('#total-carrinho');
    this.btnFinalizar = this.tela.getByRole('button', { name: 'Finalizar' });
  }

  async acessar() {
    await this.page.goto('./');
  }

  /**
   * Acessa o carrinho e recarrega se necessário até atingir o total mínimo desejado
   * após selecionar o frete informado (útil para garantir cenários de 2x+ parcelas).
   * @param {number} minimoCentavos
   * @param {'Rápido' | 'Demorado' | 'Retirar na loja'} [nomeFrete]
   * @param {number} [maxTentativas]
   */
  async acessarComTotalMinimo(minimoCentavos, nomeFrete = 'Rápido', maxTentativas = 15) {
    for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
      await this.acessar();
      const subtotalCentavos = await this.obterSubtotalCentavos();
      const freteCentavos = await this.selecionarFrete(nomeFrete);
      const totalCentavos = subtotalCentavos + freteCentavos;

      if (totalCentavos >= minimoCentavos) {
        return { subtotalCentavos, freteCentavos, totalCentavos };
      }
    }

    throw new Error(
      `Não foi possível atingir ${minimoCentavos} centavos após ${maxTentativas} tentativas`
    );
  }

  async obterSomaItensCentavos() {
    const textos = await this.precosItens.allInnerTexts();
    return textos.reduce((acc, preco) => acc + parseBRL(preco), 0);
  }

  async obterSubtotalCentavos() {
    return parseBRL(await this.subtotal.innerText());
  }

  async obterTotalCentavos() {
    return parseBRL(await this.total.innerText());
  }

  async obterFreteResumoCentavos() {
    return parseBRL(await this.freteResumo.innerText());
  }

  /**
   * Seleciona uma opção de frete pelo atributo data-nome e retorna seu valor em centavos.
   * @param {'Rápido' | 'Demorado' | 'Retirar na loja'} nomeFrete
   * @returns {Promise<number>}
   */
  async selecionarFrete(nomeFrete) {
    const opcao = this.tela.locator('label.opcao-frete', {
      has: this.page.locator(`input[name="frete"][data-nome="${nomeFrete}"]`),
    });
    const precoFreteTexto = await opcao.locator('.opcao-preco').innerText();
    await opcao.click();
    return parseBRL(precoFreteTexto);
  }

  async avancarParaPagamento() {
    await this.btnFinalizar.click();
  }
}

module.exports = { CarrinhoPage };
