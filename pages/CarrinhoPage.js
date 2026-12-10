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
   * Recarrega a aplicação até que uma condição assíncrona sobre o carrinho seja satisfeita.
   * @template T
   * @param {() => Promise<T | null>} condicao
   * @param {number} [maxTentativas]
   * @param {string} [mensagemErro]
   * @returns {Promise<T>}
   */
  async acessarAte(
    condicao,
    maxTentativas = 30,
    mensagemErro = `Condição do carrinho não atingida após ${maxTentativas} tentativas`
  ) {
    for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
      await this.acessar();
      const resultado = await condicao();
      if (resultado) {
        return resultado;
      }
    }

    throw new Error(mensagemErro);
  }

  /**
   * Acessa o carrinho e recarrega se necessário até atingir o total mínimo desejado
   * após selecionar o frete informado (útil para garantir cenários de 2x+ parcelas).
   * @param {number} minimoCentavos
   * @param {'Rápido' | 'Demorado' | 'Retirar na loja'} [nomeFrete]
   * @param {number} [maxTentativas]
   */
  async acessarComTotalMinimo(minimoCentavos, nomeFrete = 'Rápido', maxTentativas = 15) {
    return this.acessarAte(
      async () => {
        const subtotalCentavos = await this.obterSubtotalCentavos();
        const freteCentavos = await this.selecionarFrete(nomeFrete);
        const totalCentavos = subtotalCentavos + freteCentavos;
        return totalCentavos >= minimoCentavos
          ? { subtotalCentavos, freteCentavos, totalCentavos }
          : null;
      },
      maxTentativas,
      `Não foi possível atingir ${minimoCentavos} centavos após ${maxTentativas} tentativas`
    );
  }

  /**
   * Acessa o carrinho e garante uma faixa de subtotal onde o frete "Rápido" libera
   * uma quantidade de parcelas maior do que sem frete ("Retirar na loja").
   * @param {number} [maxTentativas]
   */
  async acessarComMudancaLimiteParcelas(maxTentativas = 35) {
    const calcularMaxParcelas = (centavos) => Math.min(6, Math.floor(centavos / 10000));

    return this.acessarAte(
      async () => {
        const subtotalCentavos = await this.obterSubtotalCentavos();
        const freteRapidoCentavos = await this.obterValorFreteCentavos('Rápido');
        const maxSemFrete = calcularMaxParcelas(subtotalCentavos);
        const maxComRapido = calcularMaxParcelas(subtotalCentavos + freteRapidoCentavos);

        if (maxComRapido > maxSemFrete) {
          await this.selecionarFrete('Rápido');
          return {
            subtotalCentavos,
            freteRapidoCentavos,
            maxComRapido,
            maxSemFrete,
          };
        }

        return null;
      },
      maxTentativas,
      `Não foi possível encontrar carrinho com mudança no teto de parcelas após ${maxTentativas} tentativas`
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

  obterOpcaoFrete(nomeFrete) {
    return this.tela.locator('label.opcao-frete', {
      has: this.page.locator(`input[name="frete"][data-nome="${nomeFrete}"]`),
    });
  }

  async obterValorFreteCentavos(nomeFrete) {
    const precoFreteTexto = await this.obterOpcaoFrete(nomeFrete).locator('.opcao-preco').innerText();
    return parseBRL(precoFreteTexto);
  }

  /**
   * Seleciona uma opção de frete pelo atributo data-nome e retorna seu valor em centavos.
   * @param {'Rápido' | 'Demorado' | 'Retirar na loja'} nomeFrete
   * @returns {Promise<number>}
   */
  async selecionarFrete(nomeFrete) {
    const opcao = this.obterOpcaoFrete(nomeFrete);
    const valorCentavos = await this.obterValorFreteCentavos(nomeFrete);
    await opcao.click();
    return valorCentavos;
  }

  async avancarParaPagamento() {
    await this.btnFinalizar.click();
  }
}

module.exports = { CarrinhoPage };
