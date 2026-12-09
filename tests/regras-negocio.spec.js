const { test, expect } = require('@playwright/test');
const { CarrinhoPage } = require('../pages/CarrinhoPage');
const { PagamentoPage } = require('../pages/PagamentoPage');
const { SucessoPage } = require('../pages/SucessoPage');
const { criarDadosPagamento, gerarValidadeMesOffset } = require('../utils/testData');

test.describe('Regras de negócio: parcelamento dinâmico e valor-limite de validade', () => {
  test('deve respeitar o limite dinâmico de parcelas (mín. R$ 100, teto 6x) e concluir venda parcelada', async ({
    page,
  }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    await carrinho.acessar();
    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    const freteCentavos = await carrinho.selecionarFrete('Rápido');
    const totalEsperadoCentavos = subtotalCentavos + freteCentavos;

    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const maxParcelasEsperadas = Math.min(6, Math.floor(totalEsperadoCentavos / 10000));
    const opcoesValidas = pagamento.selectParcelas.locator('option:not([disabled])');
    await expect(opcoesValidas).toHaveCount(maxParcelasEsperadas);

    const parcelaEscolhida = String(maxParcelasEsperadas);
    const dadosPagamento = criarDadosPagamento({ parcelas: parcelaEscolhida });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    expect(await pagamento.obterPopupTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(pagamento.popupParcelado).toContainText(`${parcelaEscolhida}x`);

    await pagamento.confirmarNoPopup();
    await expect(sucesso.tela).toBeVisible();
    expect(await sucesso.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(sucesso.parcelamento).toContainText(`${parcelaEscolhida}x`);
    await expect(sucesso.cartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);
  });

  test('deve aprovar venda com cartão vencendo no mês/ano atual (fronteira válida)', async ({
    page,
  }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const validadeMesAtual = gerarValidadeMesOffset(0);
    const dadosPagamento = criarDadosPagamento({ validade: validadeMesAtual, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    await pagamento.confirmarNoPopup();

    await expect(sucesso.tela).toBeVisible();
    await expect(sucesso.cartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);
  });

  test('deve recusar venda com cartão vencido no mês imediatamente anterior (fronteira expirada)', async ({
    page,
  }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const validadeMesAnterior = gerarValidadeMesOffset(-1);
    const dadosPagamento = criarDadosPagamento({ validade: validadeMesAnterior, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    await pagamento.confirmarNoPopup();

    await expect(pagamento.toastErro).toBeVisible();
    await expect(pagamento.toastErro).toHaveText(
      'Validade do cartão incorreta. Verifique a data e tente novamente.'
    );
    await expect(pagamento.tela).toBeVisible();
    await expect(sucesso.tela).toBeHidden();
    await expect(pagamento.inputValidade).toHaveClass(/invalido/);
    await expect(pagamento.erroValidade).toHaveText('Cartão com validade expirada');
    await expect(pagamento.btnPagar).toBeDisabled();
  });
});
