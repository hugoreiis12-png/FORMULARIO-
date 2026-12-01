import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export type QrStatus = 'loading' | 'ready' | 'error';

interface QrDataUrlState {
  status: QrStatus;
  dataUrl: string;
}

const QR_OPTIONS = {
  errorCorrectionLevel: 'M',
  margin: 2,
  width: 416,
  color: { dark: '#1B4315', light: '#FFFFFF' },
} as const;

export function useQrDataUrl(value: string): QrDataUrlState {
  const [state, setState] = useState<QrDataUrlState>({
    status: 'loading',
    dataUrl: '',
  });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', dataUrl: '' });
    QRCode.toDataURL(value, QR_OPTIONS)
      .then((dataUrl) => {
        if (active) setState({ status: 'ready', dataUrl });
      })
      .catch(() => {
        if (active) setState({ status: 'error', dataUrl: '' });
      });
    return () => {
      active = false;
    };
  }, [value]);

  return state;
}
