const { test, expect } = require('../fixtures/pages.fixture');
const { criarDadosPagamento } = require('../utils/testData');

test.describe('Validações de campos do formulário de pagamento', () => {
  test.beforeEach(async ({ carrinho, pagamento }) => {
    await carrinho.acessar();
    await carrinho.selecionarFrete('Retirar na loja');
    await carrinho.avancarParaPagamento();
    await expect(pagamento.tela).toBeVisible();
  });

  test('deve validar nome do titular com menos de 3 letras ou com números', async ({
    pagamento,
  }) => {
    const dados = criarDadosPagamento();

    await pagamento.preencherFormulario({ ...dados, nome: 'Jo' });
    await pagamento.inputNome.blur();

    await expect(pagamento.inputNome).toHaveClass(/invalido/);
    await expect(pagamento.erroNome).toHaveText('Informe o nome do titular (mín. 3 letras)');
    await expect(pagamento.btnPagar).toBeDisabled();

    await pagamento.inputNome.fill('Maria 123');
    await pagamento.inputNome.blur();

    await expect(pagamento.inputNome).toHaveClass(/invalido/);
    await expect(pagamento.erroNome).toHaveText('Informe o nome do titular (mín. 3 letras)');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve validar número de cartão que falha no algoritmo de Luhn', async ({ pagamento }) => {
    const dados = criarDadosPagamento();

    await pagamento.preencherFormulario({ ...dados, numero: '4111111111111112' });
    await pagamento.inputNumero.blur();

    await expect(pagamento.inputNumero).toHaveClass(/invalido/);
    await expect(pagamento.erroNumero).toHaveText('Número de cartão inválido');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve validar data de validade com mês inexistente', async ({ pagamento }) => {
    const dados = criarDadosPagamento();

    await pagamento.preencherFormulario({ ...dados, validade: '13/28' });
    await pagamento.inputValidade.blur();

    await expect(pagamento.inputValidade).toHaveClass(/invalido/);
    await expect(pagamento.erroValidade).toHaveText('Validade inválida (use MM/AA)');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve validar CVV com menos de 3 dígitos', async ({ pagamento }) => {
    const dados = criarDadosPagamento();

    await pagamento.preencherFormulario({ ...dados, cvv: '12' });
    await pagamento.inputCvv.blur();

    await expect(pagamento.inputCvv).toHaveClass(/invalido/);
    await expect(pagamento.erroCvv).toHaveText('CVV inválido');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve validar CPF com dígitos repetidos ou verificadores inválidos', async ({
    pagamento,
  }) => {
    const dados = criarDadosPagamento();

    await pagamento.preencherFormulario({ ...dados, cpf: '11111111111' });
    await pagamento.inputCpf.blur();

    await expect(pagamento.inputCpf).toHaveClass(/invalido/);
    await expect(pagamento.erroCpf).toHaveText('CPF inválido');
    await expect(pagamento.btnPagar).toBeDisabled();

    await pagamento.inputCpf.fill('12345678900');
    await pagamento.inputCpf.blur();

    await expect(pagamento.inputCpf).toHaveClass(/invalido/);
    await expect(pagamento.erroCpf).toHaveText('CPF inválido');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve exigir a seleção de parcelamento antes de habilitar o pagamento', async ({
    pagamento,
  }) => {
    const dados = criarDadosPagamento();

    await pagamento.inputNome.fill(dados.nome);
    await pagamento.inputNumero.fill(dados.numero);
    await pagamento.inputValidade.fill(dados.validade);
    await pagamento.inputCvv.fill(dados.cvv);
    await pagamento.inputCpf.fill(dados.cpf);

    await pagamento.selectParcelas.focus();
    await pagamento.selectParcelas.blur();

    await expect(pagamento.selectParcelas).toHaveClass(/invalido/);
    await expect(pagamento.erroParcelas).toHaveText('Selecione o parcelamento');
    await expect(pagamento.btnPagar).toBeDisabled();
  });

  test('deve limpar classe invalido e mensagem de erro ao corrigir campos inválidos', async ({
    pagamento,
  }) => {
    const dados = criarDadosPagamento();

    await pagamento.inputNome.fill('Jo');
    await pagamento.inputNome.blur();
    await expect(pagamento.inputNome).toHaveClass(/invalido/);
    await pagamento.inputNome.fill(dados.nome);
    await pagamento.inputNome.blur();
    await expect(pagamento.inputNome).not.toHaveClass(/invalido/);
    await expect(pagamento.erroNome).toHaveText('');

    await pagamento.inputNumero.fill('4111111111111112');
    await pagamento.inputNumero.blur();
    await expect(pagamento.inputNumero).toHaveClass(/invalido/);
    await pagamento.inputNumero.fill(dados.numero);
    await pagamento.inputNumero.blur();
    await expect(pagamento.inputNumero).not.toHaveClass(/invalido/);
    await expect(pagamento.erroNumero).toHaveText('');

    await pagamento.inputValidade.fill(dados.validade);

    await pagamento.inputCvv.fill('12');
    await pagamento.inputCvv.blur();
    await expect(pagamento.inputCvv).toHaveClass(/invalido/);
    await pagamento.inputCvv.fill(dados.cvv);
    await pagamento.inputCvv.blur();
    await expect(pagamento.inputCvv).not.toHaveClass(/invalido/);
    await expect(pagamento.erroCvv).toHaveText('');

    await pagamento.inputCpf.fill('11111111111');
    await pagamento.inputCpf.blur();
    await expect(pagamento.inputCpf).toHaveClass(/invalido/);
    await pagamento.inputCpf.fill(dados.cpf);
    await pagamento.inputCpf.blur();
    await expect(pagamento.inputCpf).not.toHaveClass(/invalido/);
    await expect(pagamento.erroCpf).toHaveText('');

    await pagamento.selectParcelas.selectOption(dados.parcelas);
    await expect(pagamento.btnPagar).toBeEnabled();
  });
});
