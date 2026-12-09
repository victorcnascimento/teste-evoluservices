const { parseBRL } = require('../utils/testData');

class PagamentoPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.tela = page.locator('#tela-pagamento');
    this.btnVoltar = this.tela.locator('.btn-voltar');
    this.titulo = this.tela.locator('.titulo');
    this.total = this.tela.locator('.valor-pagamento');

    this.inputNome = page.locator('#nome-titular');
    this.inputNumero = this.tela.locator('input[name="numero"]');
    this.inputValidade = this.tela.locator('input[name="validade"]');
    this.inputCvv = this.tela.locator('input[name="cvv"]');
    this.inputCpf = this.tela.locator('input[name="cpf"]');
    this.selectParcelas = this.tela.locator('select[name="parcelas"]');

    this.erroNome = this.tela.locator('#nome-titular + .erro');
    this.erroNumero = this.tela.locator('input[name="numero"] + .erro');
    this.erroValidade = this.tela.locator('input[name="validade"] + .erro');
    this.erroCvv = this.tela.locator('input[name="cvv"] + .erro');
    this.erroCpf = this.tela.locator('input[name="cpf"] + .erro');
    this.erroParcelas = this.tela.locator('select[name="parcelas"] + .erro');

    // Usa escopo da tela pois o id="btn-pagar" existe tanto na tela de pagamento quanto no popup
    this.btnPagar = this.tela.locator('.btn-primary');

    this.popup = page.locator('#overlay-popup');
    this.popupTotal = this.popup.locator('.popup-total');
    this.popupParcelado = this.popup.locator('.popup-parcelado');
    this.popupCartao = this.popup.locator('.popup-cartao');
    this.btnFecharPopup = this.popup.locator('.btn-fechar');
    this.btnConfirmarPopup = this.popup.locator('.btn-primary');

    this.overlayLoading = page.locator('#overlay-loading');
    this.toastErro = page.locator('#toasts .toast.toast-erro[role="alert"]');
  }

  async obterTotalCentavos() {
    return parseBRL(await this.total.innerText());
  }

  async obterPopupTotalCentavos() {
    return parseBRL(await this.popupTotal.innerText());
  }

  /**
   * Preenche o formulário completo de pagamento.
   * @param {{ nome: string, numero: string, validade: string, cvv: string, cpf: string, parcelas: string }} dados
   */
  async preencherFormulario(dados) {
    await this.inputNome.fill(dados.nome);
    await this.inputNumero.fill(dados.numero);
    await this.inputValidade.fill(dados.validade);
    await this.inputCvv.fill(dados.cvv);
    await this.inputCpf.fill(dados.cpf);
    await this.selectParcelas.selectOption(dados.parcelas);
  }

  async clicarPagar() {
    await this.btnPagar.click();
  }

  async confirmarNoPopup() {
    await this.btnConfirmarPopup.click();
  }
}

module.exports = { PagamentoPage };
