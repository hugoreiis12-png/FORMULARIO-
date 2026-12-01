import { OBS_MAX_LENGTH, type NovoRegistroPayload } from '../types.ts';

export function validateFormulario(payload: NovoRegistroPayload): string | null {
  if (!payload.nome) return 'Informe o nome antes de enviar.';
  if (!payload.produto) return 'Informe o produto antes de enviar.';
  if (!payload.processoProducao) {
    return 'Informe o processo de produção antes de enviar.';
  }
  if (payload.observacoes.length > OBS_MAX_LENGTH) {
    return `As observações não podem ultrapassar ${OBS_MAX_LENGTH} caracteres.`;
  }
  return null;
}
