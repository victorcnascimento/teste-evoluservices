const { test, expect } = require('@playwright/test');
const { CarrinhoPage } = require('../pages/CarrinhoPage');
const { PagamentoPage } = require('../pages/PagamentoPage');
const { SucessoPage } = require('../pages/SucessoPage');
const { criarDadosPagamento, gerarValidadeFutura } = require('../utils/testData');

test.describe('Checkout E2E - Evoluservices', () => {
  test('deve concluir uma venda com sucesso utilizando cartão válido', async ({ page }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    // 1. Acessa o carrinho e valida carregamento e consistência dos valores iniciais
    await carrinho.acessar();
    await expect(page).toHaveTitle('Checkout de Teste');
    await expect(carrinho.avisoTeste).toBeVisible();
    await expect(carrinho.tela).toBeVisible();
    await expect(carrinho.titulo).toHaveText('Resumo da compra');

    const quantidadeItens = await carrinho.itens.count();
    expect(quantidadeItens).toBeGreaterThanOrEqual(3);

    const somaItensCentavos = await carrinho.obterSomaItensCentavos();
    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    expect(subtotalCentavos).toBe(somaItensCentavos);
    expect(await carrinho.obterTotalCentavos()).toBe(subtotalCentavos);
    await expect(carrinho.freteResumo).toHaveText('—');
    await expect(carrinho.btnFinalizar).toBeDisabled();

    // 2. Seleciona frete e valida recálculo do total e liberação do botão Finalizar
    const freteCentavos = await carrinho.selecionarFrete('Rápido');
    const totalEsperadoCentavos = subtotalCentavos + freteCentavos;

    expect(await carrinho.obterFreteResumoCentavos()).toBe(freteCentavos);
    expect(await carrinho.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(carrinho.btnFinalizar).toBeEnabled();

    // 3. Avança para a tela de pagamento e valida manutenção do valor total
    await carrinho.avancarParaPagamento();
    await expect(carrinho.tela).toBeHidden();
    await expect(pagamento.tela).toBeVisible();
    await expect(pagamento.titulo).toHaveText('Pagamento');
    expect(await pagamento.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(pagamento.btnPagar).toBeDisabled();

    // 4. Preenche os dados de pagamento válidos e abre o popup de confirmação
    const dadosPagamento = criarDadosPagamento({ expirado: false, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    expect(await pagamento.obterPopupTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(pagamento.popupParcelado).toContainText('1x');
    await expect(pagamento.popupCartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);

    // 5. Confirma pagamento, aguarda processamento e valida tela de sucesso
    await pagamento.confirmarNoPopup();
    await expect(pagamento.popup).toBeHidden();
    await expect(pagamento.overlayLoading).toBeVisible();

    await expect(sucesso.tela).toBeVisible();
    await expect(pagamento.overlayLoading).toBeHidden();
    await expect(pagamento.tela).toBeHidden();

    expect(await sucesso.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(sucesso.parcelamento).toContainText('1x');
    await expect(sucesso.cartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);
    await expect(sucesso.btnNovaCompra).toBeVisible();
    await expect(sucesso.btnNovaCompra).toBeEnabled();
  });

  test('deve falhar a venda ao informar um cartão com data de validade vencida', async ({ page }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    // 1. Acessa o carrinho, seleciona frete e avança para o pagamento
    await carrinho.acessar();
    await expect(carrinho.tela).toBeVisible();

    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    const freteCentavos = await carrinho.selecionarFrete('Demorado');
    const totalEsperadoCentavos = subtotalCentavos + freteCentavos;

    expect(await carrinho.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    // 2. Preenche o formulário com cartão vencido (data no passado)
    const dadosCartaoVencido = criarDadosPagamento({ expirado: true, parcelas: '1' });
    await pagamento.preencherFormulario(dadosCartaoVencido);
    await expect(pagamento.btnPagar).toBeEnabled();

    // 3. Abre popup de confirmação, valida resumo e confirma o envio
    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    expect(await pagamento.obterPopupTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(pagamento.popupCartao).toHaveText(`**** ${dadosCartaoVencido.ultimos4}`);

    await pagamento.confirmarNoPopup();
    await expect(pagamento.popup).toBeHidden();
    await expect(pagamento.overlayLoading).toBeVisible();

    // 4. Valida falha no processamento: toast de erro, erro no campo de validade e bloqueio do pagamento
    await expect(pagamento.toastErro).toBeVisible();
    await expect(pagamento.toastErro).toHaveText(
      'Validade do cartão incorreta. Verifique a data e tente novamente.'
    );
    await expect(pagamento.overlayLoading).toBeHidden();

    await expect(pagamento.tela).toBeVisible();
    await expect(sucesso.tela).toBeHidden();

    await expect(pagamento.inputValidade).toHaveClass(/invalido/);
    await expect(pagamento.erroValidade).toHaveText('Cartão com validade expirada');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve permitir corrigir a validade após recusa por cartão vencido e concluir a venda', async ({
    page,
  }) => {
    const carrinho = new CarrinhoPage(page);
    const pagamento = new PagamentoPage(page);
    const sucesso = new SucessoPage(page);

    // 1. Acessa o carrinho, seleciona frete e avança para pagamento
    await carrinho.acessar();
    await expect(carrinho.tela).toBeVisible();

    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    const freteCentavos = await carrinho.selecionarFrete('Retirar na loja');
    const totalEsperadoCentavos = subtotalCentavos + freteCentavos;

    expect(await carrinho.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    // 2. Tenta pagar com data de validade vencida (simulando erro de digitação)
    const dadosPagamento = criarDadosPagamento({ expirado: true, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    await pagamento.confirmarNoPopup();

    // 3. Confirma a recusa por cartão vencido e o bloqueio do botão Pagar
    await expect(pagamento.toastErro).toBeVisible();
    await expect(pagamento.toastErro).toHaveText(
      'Validade do cartão incorreta. Verifique a data e tente novamente.'
    );
    await expect(pagamento.overlayLoading).toBeHidden();
    await expect(pagamento.tela).toBeVisible();
    await expect(sucesso.tela).toBeHidden();
    await expect(pagamento.inputValidade).toHaveClass(/invalido/);
    await expect(pagamento.erroValidade).toHaveText('Cartão com validade expirada');
    await expect(pagamento.btnPagar).toBeDisabled();

    // 4. Corrige apenas a data de validade para uma data futura e valida limpeza do erro
    await pagamento.inputValidade.fill(gerarValidadeFutura());
    await pagamento.inputValidade.blur();

    await expect(pagamento.inputValidade).not.toHaveClass(/invalido/);
    await expect(pagamento.erroValidade).toHaveText('');
    await expect(pagamento.inputNome).toHaveValue(dadosPagamento.nome);
    await expect(pagamento.btnPagar).toBeEnabled();

    // 5. Reenvia o pagamento e valida conclusão da venda com sucesso
    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();
    expect(await pagamento.obterPopupTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(pagamento.popupCartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);

    await pagamento.confirmarNoPopup();
    await expect(pagamento.popup).toBeHidden();
    await expect(pagamento.overlayLoading).toBeVisible();

    await expect(sucesso.tela).toBeVisible();
    await expect(pagamento.overlayLoading).toBeHidden();
    await expect(pagamento.tela).toBeHidden();

    expect(await sucesso.obterTotalCentavos()).toBe(totalEsperadoCentavos);
    await expect(sucesso.parcelamento).toContainText('1x');
    await expect(sucesso.cartao).toHaveText(`**** ${dadosPagamento.ultimos4}`);
    await expect(sucesso.btnNovaCompra).toBeVisible();
    await expect(sucesso.btnNovaCompra).toBeEnabled();
  });
});
