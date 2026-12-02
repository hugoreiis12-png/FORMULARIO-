export const CPF_DIGITS = 11;

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, CPF_DIGITS);
}

/** Máscara progressiva 000.000.000-00 enquanto o colaborador digita. */
export function formatCpf(value: string): string {
  const digits = onlyDigits(value);
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}
