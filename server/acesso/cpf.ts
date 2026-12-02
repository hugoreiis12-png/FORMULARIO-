const CPF_LENGTH = 11;
const REPEATED_DIGITS = /^(\d)\1+$/;

/** Dígito verificador: pesos decrescentes a partir de length + 1. */
function checkDigit(digits: string, length: number): number {
  let sum = 0;
  for (let i = 0; i < length; i += 1) sum += Number(digits[i]) * (length + 1 - i);
  const rest = (sum * 10) % 11;
  return rest === 10 ? 0 : rest;
}

/** 11 dígitos → 000.000.000-00. */
export function formatCpf(digits: string): string {
  return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

/** Devolve só os 11 dígitos de um CPF válido, ou null. */
export function normalizeCpf(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const digits = input.replace(/\D/g, '');
  if (digits.length !== CPF_LENGTH || REPEATED_DIGITS.test(digits)) return null;
  if (checkDigit(digits, 9) !== Number(digits[9])) return null;
  if (checkDigit(digits, 10) !== Number(digits[10])) return null;
  return digits;
}
