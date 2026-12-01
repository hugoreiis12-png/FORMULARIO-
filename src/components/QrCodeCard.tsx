import { Loader2 } from 'lucide-react';
import { useQrDataUrl } from '../hooks/useQrDataUrl';
import { buildFormPath, buildFormUrl } from '../utils/qrUrl';

interface QrCodeCardProps {
  value: string;
}

export function QrCodeCard({ value }: QrCodeCardProps) {
  const { status, dataUrl } = useQrDataUrl(buildFormUrl(window.location.origin, value));

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${value.toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}-formulario.png`;
    link.click();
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
        onClick={handleDownload}
        disabled={status !== 'ready'}
        className="btn-ghost"
      >
        Baixar PNG
      </button>
    </section>
  );
}
