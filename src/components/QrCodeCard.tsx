import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useQrDataUrl } from '../hooks/useQrDataUrl';
import { openPrintBanner } from '../utils/printBanner';
import { buildFormPath, buildFormUrl } from '../utils/qrUrl';
import { LOGO_URL } from '../utils/tema';

interface QrCodeCardProps {
  value: string;
}

export function QrCodeCard({ value }: QrCodeCardProps) {
  const formUrl = buildFormUrl(window.location.origin, value);
  const { status, dataUrl } = useQrDataUrl(formUrl);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleBanner = () => {
    const opened = openPrintBanner({
      formUrl,
      station: value,
      logoUrl: `${window.location.origin}${LOGO_URL}`,
    });
    setPopupBlocked(!opened);
  };

  return (
    <section className="glass-card reveal reveal-stagger items-center gap-4">
      <h1 className="text-base leading-5.5 font-semibold">QR Code da estação</h1>

      <div className="flex size-58 items-center justify-center rounded-2xl bg-white p-3">
        {status === 'ready' && (
          <img src={dataUrl} alt={`QR Code ${value}`} className="reveal size-52" />
        )}
        {status === 'loading' && (
          <Loader2 className="size-8 animate-spin text-brand" aria-label="Gerando QR Code" />
        )}
        {status === 'error' && (
          <p role="alert" className="text-center text-sm font-medium text-red-700">
            Não foi possível gerar o QR Code.
          </p>
        )}
      </div>

      <p className="max-w-full font-mono text-[11px] leading-3.75 break-all text-white/80">
        {buildFormPath(value)}
      </p>

      <button
        type="button"
        onClick={handleBanner}
        disabled={status !== 'ready'}
        className="btn-ghost"
      >
        Baixar banner
      </button>

      {popupBlocked && (
        <p role="alert" className="text-center text-sm text-amber-200">
          Permita pop-ups neste site para abrir o banner.
        </p>
      )}
    </section>
  );
}
