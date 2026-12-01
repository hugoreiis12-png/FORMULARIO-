import { cn } from '../lib/utils';
import { OBS_MAX_LENGTH } from '../types';
import { FormField } from './FormField';

const NEAR_LIMIT_THRESHOLD = 25;

interface ObservacoesFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function ObservacoesField({ value, onChange }: ObservacoesFieldProps) {
  const isNearLimit = OBS_MAX_LENGTH - value.length <= NEAR_LIMIT_THRESHOLD;

  return (
    <FormField id="campo-obs" label="Observações (campo livre):">
      <textarea
        id="campo-obs"
        name="observacoes"
        maxLength={OBS_MAX_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, OBS_MAX_LENGTH))}
        placeholder="Descreva observações do lote ou ocorrências (até 150 caracteres)"
        className="glass-input"
      />
      <p
        aria-live="polite"
        className={cn(
          'text-right text-xs leading-4.25 tabular-nums',
          isNearLimit ? 'text-amber-200' : 'text-white/80',
        )}
      >
        {value.length} / {OBS_MAX_LENGTH}
      </p>
    </FormField>
  );
}
