import { useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { AccessDeniedNotice } from './components/AccessDeniedNotice';
import { FormularioRoute } from './components/FormularioRoute';
import { QrCodeCard } from './components/QrCodeCard';
import { cn } from './lib/utils';
import type { AppRoute, FormPrefill } from './types';
import { DEFAULT_QR_ORIGEM } from './utils/qrUrl';

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'RegistroQR',
  '/formulario': 'Formulário',
};

function resolveRouteFromLocation(): { route: AppRoute; prefill: FormPrefill } {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);

  const prefill: FormPrefill = {
    qrOrigem:
      params.get('qr') || params.get('estacao') || params.get('lote') || undefined,
    produto: params.get('produto') || params.get('product') || undefined,
    processoProducao:
      params.get('processo') ||
      params.get('processoProducao') ||
      params.get('process') ||
      undefined,
  };

  if (path === '/formulario' || params.get('view') === 'formulario') {
    return { route: '/formulario', prefill };
  }
  return { route: '/', prefill: {} };
}

export default function App() {
  const [location, setLocation] = useState(resolveRouteFromLocation);
  const { route, prefill } = location;

  useEffect(() => {
    const handlePopState = () => setLocation(resolveRouteFromLocation());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [accessDenied, setAccessDenied] = useState(false);

  const goToRegistrar = () => {
    window.history.pushState({}, '', '/');
    setLocation({ route: '/', prefill: {} });
    window.scrollTo({ top: 0 });
  };

  const handleAccessDenied = () => {
    setAccessDenied(true);
    goToRegistrar();
  };

  const clearPrefill = () => {
    window.history.replaceState({}, '', '/formulario');
    setLocation({ route: '/formulario', prefill: { qrOrigem: '' } });
  };

  return (
    <div className="app-backdrop">
      <AppHeader title={ROUTE_TITLES[route]} />
      <main
        className={cn(
          'mx-auto w-full max-w-97.5 px-5 pb-14',
          route === '/' ? 'pt-19.75' : 'pt-7.5',
        )}
      >
        {route === '/' && accessDenied && <AccessDeniedNotice />}
        {route === '/' ? (
          <QrCodeCard value={DEFAULT_QR_ORIGEM} />
        ) : (
          <FormularioRoute
            prefill={prefill}
            onClearPrefill={clearPrefill}
            onBackToQr={goToRegistrar}
            onAccessDenied={handleAccessDenied}
          />
        )}
      </main>
    </div>
  );
}
