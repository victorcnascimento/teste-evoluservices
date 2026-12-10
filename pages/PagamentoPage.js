const { expect } = require('@playwright/test');
const { parseBRL } = require('../utils/testData');

class PagamentoPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.tela = page.locator('#tela-pagamento');
    this.btnVoltar = this.tela.getByRole('button', { name: 'Voltar' });
    this.titulo = this.tela.getByRole('heading', { level: 1 });
    this.total = this.tela.locator('.valor-pagamento');

    this.inputNome = this.tela.getByPlaceholder('Como está no cartão');
    this.inputNumero = this.tela.getByPlaceholder('0000 0000 0000 0000');
    this.inputValidade = this.tela.getByPlaceholder('MM/AA');
    this.inputCvv = this.tela.getByPlaceholder('123');
    this.inputCpf = this.tela.getByPlaceholder('000.000.000-00');
    this.selectParcelas = this.tela.getByRole('combobox');

    this.erroNome = this.tela.locator('#nome-titular + .erro');
    this.erroNumero = this.tela.locator('input[name="numero"] + .erro');
    this.erroValidade = this.tela.locator('input[name="validade"] + .erro');
    this.erroCvv = this.tela.locator('input[name="cvv"] + .erro');
    this.erroCpf = this.tela.locator('input[name="cpf"] + .erro');
    this.erroParcelas = this.tela.locator('select[name="parcelas"] + .erro');

    // Usa escopo da tela + getByRole pois o id="btn-pagar" existe tanto na tela quanto no popup
    this.btnPagar = this.tela.getByRole('button', { name: 'Pagar' });

    this.popup = page.locator('#overlay-popup');
    this.popupTotal = this.popup.locator('.popup-total');
    this.popupParcelado = this.popup.locator('.popup-parcelado');
    this.popupCartao = this.popup.locator('.popup-cartao');
    this.btnFecharPopup = this.popup.locator('.btn-fechar');
    this.btnConfirmarPopup = this.popup.getByRole('button', { name: 'Pagar' });

    this.overlayLoading = page.locator('#overlay-loading');
    this.toastErro = page.getByRole('alert');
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

  /**
   * Valida o estado completo de recusa após envio de cartão com validade expirada.
   */
  async validarRecusaCartaoExpirado() {
    await expect(this.toastErro).toBeVisible();
    await expect(this.toastErro).toHaveText(
      'Validade do cartão incorreta. Verifique a data e tente novamente.'
    );
    await expect(this.overlayLoading).toBeHidden();
    await expect(this.tela).toBeVisible();
    await expect(this.inputValidade).toHaveClass(/invalido/);
    await expect(this.erroValidade).toHaveText('Cartão com validade expirada');
    await expect(this.btnPagar).toBeDisabled();
  }
}

module.exports = { PagamentoPage };
