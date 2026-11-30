// Validação de CNPJ (numérico e alfanumérico — IN RFB nº 2.229/2024, vigente desde julho/2026)
// e de CPF. O dígito verificador prova apenas consistência de digitação, não existência cadastral.

const PESOS_CNPJ_DV1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_DV2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

export function normalizarCnpj(valor) {
  return String(valor ?? '').toUpperCase().replace(/[.\-/\s]/g, '');
}

function dvModulo11(base, pesos) {
  // Cada caractere vale (código ASCII − 48): '0'..'9' → 0..9; 'A'..'Z' → 17..42.
  const soma = [...base].reduce((acc, c, i) => acc + (c.charCodeAt(0) - 48) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function cnpjValido(cnpj) {
  if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  const dv1 = dvModulo11(cnpj.slice(0, 12), PESOS_CNPJ_DV1);
  const dv2 = dvModulo11(cnpj.slice(0, 12) + dv1, PESOS_CNPJ_DV2);
  return cnpj.slice(12) === `${dv1}${dv2}`;
}

export function normalizarCpf(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}

export function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (n) => {
    const soma = [...cpf.slice(0, n)].reduce((acc, d, i) => acc + Number(d) * (n + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(9) === Number(cpf[9]) && dv(10) === Number(cpf[10]);
}
