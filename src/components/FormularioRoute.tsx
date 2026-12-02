import { Loader2 } from 'lucide-react';
import { useAcesso } from '../hooks/useAcesso';
import type { FormPrefill } from '../types';
import { CpfAccessView } from './CpfAccessView';
import { FormularioView } from './FormularioView';

interface FormularioRouteProps {
  prefill: FormPrefill;
  onClearPrefill: () => void;
  onBackToQr: () => void;
  onAccessDenied: () => void;
}

/** Pelo nome público, o formulário só aparece depois do CPF autorizado. */
export function FormularioRoute({ onAccessDenied, ...formProps }: FormularioRouteProps) {
  const { state, check, confirmCpf } = useAcesso();

  if (state === 'verificando') {
    return (
      <div className="glass-card items-center">
        <Loader2 className="size-8 animate-spin" aria-label="Verificando acesso" />
      </div>
    );
  }
  if (state === 'erro') {
    return (
      <div className="glass-card items-center gap-4">
        <p role="alert" className="text-center text-sm font-medium">
          Não foi possível verificar o acesso.
        </p>
        <button type="button" onClick={() => void check()} className="btn-ghost">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (state === 'pedir-cpf') {
    return <CpfAccessView onConfirm={confirmCpf} onDenied={onAccessDenied} />;
  }
  return <FormularioView {...formProps} />;
}
