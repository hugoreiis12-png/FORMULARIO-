import { CheckCircle2 } from 'lucide-react';
import type { RegistroProducao } from '../types';

interface RegistroConfirmationProps {
  registro: RegistroProducao;
  onNewForm: () => void;
  onBackToQr: () => void;
}

const DETAIL_ROWS: Array<{ label: string; value: (r: RegistroProducao) => string | undefined }> = [
  { label: 'Nome', value: (r) => r.nome },
  { label: 'Produto', value: (r) => r.produto },
  { label: 'Processo de Produção', value: (r) => r.processoProducao },
  { label: 'Observações', value: (r) => r.observacoes || 'Sem observações' },
  { label: 'QR Code lido', value: (r) => r.qrOrigem },
];

export function RegistroConfirmation({
  registro,
  onNewForm,
  onBackToQr,
}: RegistroConfirmationProps) {
  return (
    <section className="glass-card reveal reveal-stagger gap-5">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-eyebrow" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">Formulário enviado com sucesso</h1>
          <p className="font-mono text-xs text-white/80">
            {registro.protocolo} · {new Date(registro.criadoEm).toLocaleString('pt-BR')}
          </p>
        </div>
      </div>

      <dl className="divide-y divide-white/20 text-sm">
        {DETAIL_ROWS.filter((row) => row.value(registro)).map((row) => (
          <div key={row.label} className="flex flex-col gap-1 py-3">
            <dt className="text-white/70">{row.label}</dt>
            <dd className="font-medium break-words">{row.value(registro)}</dd>
          </div>
        ))}
      </dl>

      <button type="button" onClick={onNewForm} className="btn-gradient">
        Preencher novo formulário
      </button>
      <button type="button" onClick={onBackToQr} className="btn-ghost">
        Registrar novo QRCode
      </button>
    </section>
  );
}
