import { useCallback, useEffect, useState } from 'react';
import { getAcessoStatus, postCpf } from '../services/acessoApi';
import type { AcessoState, CpfResult } from '../types';

export function useAcesso() {
  const [state, setState] = useState<AcessoState>('verificando');

  const check = useCallback(async () => {
    setState('verificando');
    try {
      const status = await getAcessoStatus();
      setState(status.liberado ? 'liberado' : 'pedir-cpf');
    } catch {
      setState('erro');
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  const confirmCpf = async (cpf: string): Promise<CpfResult> => {
    const result = await postCpf(cpf);
    if (result === 'autorizado') setState('liberado');
    return result;
  };

  return { state, check, confirmCpf };
}
