const { test, expect } = require('../fixtures/pages.fixture');
const { criarDadosPagamento, gerarValidadeMesOffset } = require('../utils/testData');

test.describe('Regras de negócio: parcelamento dinâmico e valor-limite de validade', () => {
  test('deve respeitar o limite dinâmico de parcelas (mín. R$ 100, teto 6x) e concluir venda parcelada (2x+)', async ({
    carrinho,
    pagamento,
    sucesso,
  }) => {
    const { totalCentavos: totalEsperadoCentavos } = await carrinho.acessarComTotalMinimo(
      20000,
      'Rápido'
    );

    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const maxParcelasEsperadas = Math.min(6, Math.floor(totalEsperadoCentavos / 10000));
    expect(maxParcelasEsperadas).toBeGreaterThanOrEqual(2);

    const opcoesValidas = pagamento.selectParcelas.locator('option:not([disabled])');
    await expect(opcoesValidas).toHaveCount(maxParcelasEsperadas);
    await expect(opcoesValidas.last()).toContainText('sem juros');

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
    carrinho,
    pagamento,
    sucesso,
  }) => {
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
    carrinho,
    pagamento,
    sucesso,
  }) => {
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

    await pagamento.validarRecusaCartaoExpirado();
    await expect(sucesso.tela).toBeHidden();
  });

  test('deve concluir venda com cartão Amex (15 dígitos) e CVV de 4 dígitos', async ({
    carrinho,
    pagamento,
    sucesso,
  }) => {
    await carrinho.acessar();
    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    const freteCentavos = await carrinho.selecionarFrete('Retirar na loja');
    const totalEsperadoCentavos = subtotalCentavos + freteCentavos;

    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const dadosAmex = criarDadosPagamento({
      prefixo: '378282',
      tamanhoCartao: 15,
      cvv: '1234',
      parcelas: '1',
    });
    await pagamento.preencherFormulario(dadosAmex);
    await expect(pagamento.inputNumero).toHaveValue(
      dadosAmex.numero.replace(/(.{4})/g, '$1 ').trim()
    );
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    await expect(pagamento.popupCartao).toHaveText(`**** ${dadosAmex.ultimos4}`);

    await pagamento.confirmarNoPopup();
    await expect(sucesso.tela).toBeVisible();
    expect(await sucesso.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(sucesso.cartao).toHaveText(`**** ${dadosAmex.ultimos4}`);
  });
});
