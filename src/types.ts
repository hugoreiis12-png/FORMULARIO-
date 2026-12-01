export type AppRoute = '/' | '/formulario';

export interface RegistroProducao {
  id: string;
  protocolo: string;
  nome: string;
  produto: string;
  processoProducao: string;
  observacoes: string;
  qrOrigem?: string;
  criadoEm: string;
}

export interface NovoRegistroPayload {
  nome: string;
  produto: string;
  processoProducao: string;
  observacoes: string;
  qrOrigem?: string;
}

export interface FormPrefill {
  produto?: string;
  processoProducao?: string;
  qrOrigem?: string;
}

export const OBS_MAX_LENGTH = 150;
