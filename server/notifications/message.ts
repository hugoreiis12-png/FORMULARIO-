import type { RegistroProducao } from '../../src/types.ts';

const TIME_ZONE = 'America/Sao_Paulo';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function toSingleLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function toRows(registro: RegistroProducao): Array<[string, string]> {
  return [
    ['Protocolo', registro.protocolo],
    ['Data', new Date(registro.criadoEm).toLocaleString('pt-BR', { timeZone: TIME_ZONE })],
    ['Nome', registro.nome],
    ['Produto', registro.produto],
    ['Processo de Produção', registro.processoProducao],
    ['Observações', registro.observacoes || 'Sem observações'],
    ['QR Code lido', registro.qrOrigem || 'Não informado'],
  ];
}

function toHtml(rows: Array<[string, string]>): string {
  const cell = 'padding:8px 12px;border:1px solid #b7ccba;text-align:left;vertical-align:top';
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><th style="${cell};background:#e0ede2">${escapeHtml(label)}</th>` +
        `<td style="${cell};white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  return (
    '<div style="font-family:Arial,sans-serif;color:#1f2937">' +
    '<h2 style="color:#1b4315">Novo registro de sugestão </h2>' +
    `<table style="border-collapse:collapse">${body}</table></div>`
  );
}

export function buildRegistroEmail(registro: RegistroProducao) {
  const rows = toRows(registro);
  return {
    subject: toSingleLine(`Novo registro de registro de sugestão${registro.protocolo} - ${registro.produto}`),
    text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    html: toHtml(rows),
  };
}
