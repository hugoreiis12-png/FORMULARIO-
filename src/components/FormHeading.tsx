interface QrSourceProps {
  qrOrigem: string;
  onClear: () => void;
}

export function FormHeading() {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm leading-5 font-medium text-eyebrow">Formulário de Produção</p>
      <h1 className="text-2xl leading-7.25 font-semibold">
        Coloborador JFC
        <br />
        Registre sua sugestão para de produtos e processos.
      </h1>
    </div>
  );
}

export function QrSource({ qrOrigem, onClear }: QrSourceProps) {
  return (
    <p className="text-xs leading-4.25 text-white/80">
      QR Code: {qrOrigem} ·{' '}
      <button type="button" onClick={onClear} className="cursor-pointer hover:underline">
        Limpar referência
      </button>
    </p>
  );
}
