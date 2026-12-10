/**
 * Converte um valor monetário em BRL (ex: "R$ 294,12") para centavos (ex: 29412).
 * @param {string} texto
 * @returns {number}
 */
function parseBRL(texto) {
  const limpo = texto.replace(/[^\d,]/g, '').replace(',', '.');
  return Math.round(parseFloat(limpo) * 100);
}

/**
 * Gera um número de cartão válido pelo algoritmo de Luhn (16 dígitos por padrão, 15 para Amex).
 * @param {string} [prefixo]
 * @param {number} [tamanho]
 * @returns {string}
 */
function gerarCartaoValido(prefixo = '453201', tamanho = 16) {
  const digitos = prefixo.split('').map(Number);

  while (digitos.length < tamanho - 1) {
    digitos.push(Math.floor(Math.random() * 10));
  }

  let soma = 0;
  for (let i = digitos.length - 1, dobrar = true; i >= 0; i--, dobrar = !dobrar) {
    let d = digitos[i];
    if (dobrar) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    soma += d;
  }

  const digitoVerificador = (10 - (soma % 10)) % 10;
  digitos.push(digitoVerificador);

  return digitos.join('');
}

/**
 * Gera um CPF de 11 dígitos com dígitos verificadores válidos.
 * @returns {string}
 */
function gerarCpfValido() {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));

  // Evita sequência com todos os dígitos iguais
  if (base.every((d) => d === base[0])) {
    base[8] = (base[8] + 1) % 10;
  }

  const calcularDigito = (numeros) => {
    const pesoInicial = numeros.length + 1;
    const soma = numeros.reduce((acc, num, idx) => acc + num * (pesoInicial - idx), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  const d1 = calcularDigito(base);
  const d2 = calcularDigito([...base, d1]);

  return [...base, d1, d2].join('');
}

/**
 * Retorna uma data de validade MM/AA garantidamente futura.
 * @param {number} anosAFrente
 * @returns {string}
 */
function gerarValidadeFutura(anosAFrente = 2) {
  const hoje = new Date();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const ano = String((hoje.getFullYear() + anosAFrente) % 100).padStart(2, '0');
  return `${mes}/${ano}`;
}

/**
 * Retorna uma data de validade MM/AA garantidamente vencida (no passado).
 * @param {number} anosAtras
 * @returns {string}
 */
function gerarValidadeVencida(anosAtras = 2) {
  const hoje = new Date();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const ano = String((hoje.getFullYear() - anosAtras) % 100).padStart(2, '0');
  return `${mes}/${ano}`;
}

/**
 * Retorna uma data de validade MM/AA deslocada em N meses a partir do mês atual.
 * Usa dia 1 antes de alterar o mês para evitar overflow em dias 29/30/31.
 * @param {number} offsetMeses (0 = mês atual, -1 = mês anterior, +1 = próximo mês)
 * @returns {string}
 */
function gerarValidadeMesOffset(offsetMeses) {
  const data = new Date();
  data.setDate(1);
  data.setMonth(data.getMonth() + offsetMeses);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = String(data.getFullYear() % 100).padStart(2, '0');
  return `${mes}/${ano}`;
}

/**
 * Monta um conjunto completo de dados de pagamento para os testes E2E.
 * @param {{ expirado?: boolean, validade?: string, parcelas?: string, nome?: string, cvv?: string, prefixo?: string, tamanhoCartao?: number }} [opcoes]
 */
function criarDadosPagamento(opcoes = {}) {
  const {
    expirado = false,
    validade,
    parcelas = '1',
    nome = 'Maria Silva Teste',
    cvv = '123',
    prefixo = '453201',
    tamanhoCartao = 16,
  } = opcoes;

  const numero = gerarCartaoValido(prefixo, tamanhoCartao);

  return {
    nome,
    numero,
    ultimos4: numero.slice(-4),
    validade: validade ?? (expirado ? gerarValidadeVencida() : gerarValidadeFutura()),
    cvv,
    cpf: gerarCpfValido(),
    parcelas,
  };
}

module.exports = {
  parseBRL,
  gerarCartaoValido,
  gerarCpfValido,
  gerarValidadeFutura,
  gerarValidadeVencida,
  gerarValidadeMesOffset,
  criarDadosPagamento,
};
