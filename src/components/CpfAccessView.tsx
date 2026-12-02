import { useState } from 'react';
import type { CpfResult } from '../types';
import { CPF_DIGITS, formatCpf, onlyDigits } from '../utils/cpf';
import { FormField } from './FormField';

interface CpfAccessViewProps {
  onConfirm: (cpf: string) => Promise<CpfResult>;
  onDenied: () => void;
}

const CPF_INPUT_ID = 'campo-cpf';
const INCOMPLETE_MESSAGE = 'Informe os 11 números do CPF.';
const CONNECTION_ERROR_MESSAGE = 'Erro de conexão ao verificar o CPF.';

export function CpfAccessView({ onConfirm, onDenied }: CpfAccessViewProps) {
  const [cpf, setCpf] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const digits = onlyDigits(cpf);
    if (digits.length !== CPF_DIGITS) {
      setError(INCOMPLETE_MESSAGE);
      return;
    }
    setChecking(true);
    setError(null);
    try {
      if ((await onConfirm(digits)) === 'negado') onDenied();
    } catch (err) {
      setError(err instanceof Error ? err.message : CONNECTION_ERROR_MESSAGE);
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-card reveal reveal-stagger gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm leading-5 font-medium text-eyebrow">Acesso do colaborador</p>
        <h1 className="text-2xl leading-7.25 font-semibold">Informe seu CPF para continuar</h1>
      </div>

      <FormField id={CPF_INPUT_ID} label="CPF: *">
        <input
          id={CPF_INPUT_ID}
          name="cpf"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          value={cpf}
          onChange={(e) => setCpf(formatCpf(e.target.value))}
          placeholder="000.000.000-00"
          className="glass-input"
        />
      </FormField>

      {error && (
        <p role="alert" className="rounded-xl bg-white/90 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={checking} className="btn-gradient">
        {checking ? 'Verificando...' : 'Continuar'}
      </button>
    </form>
  );
}
