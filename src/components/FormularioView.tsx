import { useEffect, useState } from 'react';
import { useRegistroSubmit } from '../hooks/useRegistroSubmit';
import type { FormPrefill } from '../types';
import { FormField } from './FormField';
import { FormHeading, QrSource } from './FormHeading';
import { ObservacoesField } from './ObservacoesField';
import { RegistroConfirmation } from './RegistroConfirmation';

interface FormularioViewProps {
  prefill: FormPrefill;
  onClearPrefill: () => void;
  onBackToQr: () => void;
}

const TEXT_FIELDS = [
  { key: 'nome', label: 'Nome: *', placeholder: 'Digite seu nome completo' },
  { key: 'produto', label: 'Produto: *', placeholder: 'Ex.: Suporte Metálico SM-40' },
  {
    key: 'processoProducao',
    label: 'Processo de Produção: *',
    placeholder: 'Digite o processo de produção',
  },
] as const;

export function FormularioView({ prefill, onClearPrefill, onBackToQr }: FormularioViewProps) {
  const [values, setValues] = useState({
    nome: '',
    produto: prefill.produto ?? '',
    processoProducao: prefill.processoProducao ?? '',
    observacoes: '',
  });
  const [qrOrigem, setQrOrigem] = useState(prefill.qrOrigem ?? '');
  const { submitting, error, record, submit, reset } = useRegistroSubmit();

  useEffect(() => {
    if (prefill.qrOrigem !== undefined) setQrOrigem(prefill.qrOrigem);
  }, [prefill]);

  const setValue = (key: keyof typeof values, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submit({
      nome: values.nome.trim(),
      produto: values.produto.trim(),
      processoProducao: values.processoProducao.trim(),
      observacoes: values.observacoes.trim(),
      qrOrigem: qrOrigem.trim() || undefined,
    });
  };

  const handleNewForm = () => {
    setValues((current) => ({ ...current, nome: '', observacoes: '' }));
    reset();
  };

  if (record) {
    return (
      <RegistroConfirmation registro={record} onNewForm={handleNewForm} onBackToQr={onBackToQr} />
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-card reveal reveal-stagger gap-5">
      <button
        type="button"
        onClick={onBackToQr}
        className="cursor-pointer self-start text-xs leading-4.25 text-white/80 hover:text-white"
      >
        ← Registrar QRCode
      </button>
      <FormHeading />
      {qrOrigem && <QrSource qrOrigem={qrOrigem} onClear={onClearPrefill} />}

      {TEXT_FIELDS.map((field) => (
        <FormField key={field.key} id={`campo-${field.key}`} label={field.label}>
          <input
            id={`campo-${field.key}`}
            name={field.key}
            type="text"
            required
            maxLength={120}
            value={values[field.key]}
            onChange={(e) => setValue(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="glass-input"
          />
        </FormField>
      ))}

      <ObservacoesField
        value={values.observacoes}
        onChange={(value) => setValue('observacoes', value)}
      />

      {error && (
        <p role="alert" className="rounded-xl bg-white/90 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn-gradient">
        {submitting ? 'Enviando registro...' : 'Enviar formulário'}
      </button>

      <p className="text-center text-xs leading-4.25 text-white/70">
        Campos com * são obrigatórios.
      </p>
    </form>
  );
}
