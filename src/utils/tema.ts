export type Tema = 'verde' | 'laranja';

const LOGOS: Record<Tema, string> = {
  verde: '/assets/jfc-logo.png',
  laranja: '/assets/jfc-verduras-logo.png',
};

/** Estação impressa no QR de cada unidade: matriz (Teresópolis) e Nordeste. */
const QR_ORIGENS: Record<Tema, string> = {
  verde: 'ESTACAO-01/TERE',
  laranja: 'ESTACAO-02/NORDESTE',
};

/** O servidor marca <html data-tema> pelo endereço acessado; em dev, ?tema=laranja simula. */
function resolveTema(): Tema {
  const fromServer = document.documentElement.dataset.tema;
  const fromQuery = import.meta.env.DEV ? new URLSearchParams(location.search).get('tema') : null;
  const tema = fromServer ?? fromQuery;
  if (tema === 'laranja') document.documentElement.dataset.tema = tema;
  return tema === 'laranja' ? 'laranja' : 'verde';
}

export const TEMA: Tema = resolveTema();
export const LOGO_URL = LOGOS[TEMA];
export const QR_ORIGEM = QR_ORIGENS[TEMA];
