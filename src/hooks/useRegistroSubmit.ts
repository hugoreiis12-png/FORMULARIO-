import { useState } from 'react';
import { postRegistro } from '../services/registrosApi';
import type { NovoRegistroPayload, RegistroProducao } from '../types';
import { validateFormulario } from '../utils/validateFormulario';

const CONNECTION_ERROR_MESSAGE = 'Erro de conexão ao salvar o registro.';

export function useRegistroSubmit() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<RegistroProducao | null>(null);

  const submit = async (payload: NovoRegistroPayload) => {
    const validationError = validateFormulario(payload);
    setError(validationError);
    if (validationError) return;

    setSubmitting(true);
    try {
      setRecord(await postRegistro(payload));
    } catch (err) {
      setError(err instanceof Error ? err.message : CONNECTION_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setRecord(null);
    setError(null);
  };

  return { submitting, error, record, submit, reset };
}
