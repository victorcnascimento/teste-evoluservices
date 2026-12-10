const { test, expect } = require('../fixtures/pages.fixture');
const { criarDadosPagamento } = require('../utils/testData');

test.describe('Navegação e controle de fluxo no checkout', () => {
  test('deve fechar o popup de confirmação sem disparar pagamento e preservar os dados preenchidos', async ({
    carrinho,
    pagamento,
    sucesso,
  }) => {
    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const dadosPagamento = criarDadosPagamento({ expirado: false, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.clicarPagar();
    await expect(pagamento.popup).toBeVisible();

    await pagamento.btnFecharPopup.click();
    await expect(pagamento.popup).toBeHidden();
    await expect(pagamento.overlayLoading).toBeHidden();
    await expect(sucesso.tela).toBeHidden();
    await expect(pagamento.tela).toBeVisible();

    await expect(pagamento.inputNome).toHaveValue(dadosPagamento.nome);
    await expect(pagamento.inputValidade).toHaveValue(dadosPagamento.validade);
    await expect(pagamento.inputCvv).toHaveValue(dadosPagamento.cvv);
    await expect(pagamento.btnPagar).toBeEnabled();
  });

  test('deve voltar ao carrinho, alterar o frete selecionado e atualizar o total no pagamento', async ({
    carrinho,
    pagamento,
  }) => {
    await carrinho.acessar();
    await expect(carrinho.tela).toBeVisible();

    const subtotalCentavos = await carrinho.obterSubtotalCentavos();
    const freteRapidoCentavos = await carrinho.selecionarFrete('Rápido');
    const totalComRapido = subtotalCentavos + freteRapidoCentavos;

    expect(await carrinho.obterTotalCentavos()).toBe(totalComRapido);
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();
    expect(await pagamento.obterTotalCentavos()).toBe(totalComRapido);

    await pagamento.btnVoltar.click();
    await expect(carrinho.tela).toBeVisible();
    await expect(pagamento.tela).toBeHidden();
    expect(await carrinho.obterTotalCentavos()).toBe(totalComRapido);

    const freteRetiradaCentavos = await carrinho.selecionarFrete('Retirar na loja');
    const totalComRetirada = subtotalCentavos + freteRetiradaCentavos;
    expect(freteRetiradaCentavos).toBe(0);
    expect(await carrinho.obterTotalCentavos()).toBe(totalComRetirada);

    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();
    expect(await pagamento.obterTotalCentavos()).toBe(totalComRetirada);
  });

  test('deve reiniciar o fluxo para o carrinho limpo ao clicar em "Nova compra" após sucesso', async ({
    browserName,
    carrinho,
    pagamento,
    sucesso,
  }) => {
    test.fail(
      browserName === 'firefox',
      'Bug conhecido no Firefox: location.reload() preserva #btn-finalizar habilitado — reportado em Report de Bugs no Trello'
    );

    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();

    const dadosPagamento = criarDadosPagamento({ expirado: false, parcelas: '1' });
    await pagamento.preencherFormulario(dadosPagamento);
    await pagamento.clicarPagar();
    await pagamento.confirmarNoPopup();

    await expect(sucesso.tela).toBeVisible();
    await expect(sucesso.btnNovaCompra).toBeEnabled();

    await sucesso.btnNovaCompra.click();

    await expect(carrinho.tela).toBeVisible();
    await expect(sucesso.tela).toBeHidden();
    await expect(pagamento.tela).toBeHidden();
    await expect(carrinho.freteResumo).toHaveText('—');
    await expect(carrinho.btnFinalizar).toBeDisabled();

    const somaItensCentavos = await carrinho.obterSomaItensCentavos();
    expect(await carrinho.obterSubtotalCentavos()).toBe(somaItensCentavos);
    expect(await carrinho.obterTotalCentavos()).toBe(somaItensCentavos);
  });

  test('deve descartar parcela incompatível e preservar parcela válida ao alterar frete via botão Voltar', async ({
    carrinho,
    pagamento,
  }) => {
    const { subtotalCentavos, maxComRapido, maxSemFrete } =
      await carrinho.acessarComMudancaLimiteParcelas();

    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    const opcoesValidas = pagamento.selectParcelas.locator('option:not([disabled])');
    await expect(opcoesValidas).toHaveCount(maxComRapido);

    const dadosPagamento = criarDadosPagamento({ parcelas: String(maxComRapido) });
    await pagamento.preencherFormulario(dadosPagamento);
    await expect(pagamento.selectParcelas).toHaveValue(String(maxComRapido));
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.btnVoltar.click();
    await expect(carrinho.tela).toBeVisible();

    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    expect(await pagamento.obterTotalCentavos()).toBe(subtotalCentavos);
    await expect(opcoesValidas).toHaveCount(maxSemFrete);
    await expect(pagamento.inputNome).toHaveValue(dadosPagamento.nome);
    await expect(pagamento.inputValidade).toHaveValue(dadosPagamento.validade);
    await expect(pagamento.inputCvv).toHaveValue(dadosPagamento.cvv);
    await expect(pagamento.selectParcelas).toHaveValue('');
    await expect(pagamento.btnPagar).toBeDisabled();

    await pagamento.selectParcelas.selectOption('1');
    await expect(pagamento.btnPagar).toBeEnabled();

    await pagamento.btnVoltar.click();
    await expect(carrinho.tela).toBeVisible();

    await carrinho.selecionarFrete('Demorado');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();

    await expect(pagamento.selectParcelas).toHaveValue('1');
    await expect(pagamento.btnPagar).toBeEnabled();
  });
});
