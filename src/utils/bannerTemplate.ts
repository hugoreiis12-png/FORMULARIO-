export const BANNER_HEADLINE = 'Escaneie aqui para ser redirecionado';

/** Documento do banner A4; imagens e textos variáveis são preenchidos pelo DOM. */
export const BANNER_DOCUMENT = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=820">
<title>Banner QR Code</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;700&display=swap">
<style>
@page { size: A4 portrait; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Poppins, Arial, sans-serif; background: #e5e7eb; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { width: 210mm; height: 296mm; margin: 0 auto; padding: 16mm; overflow: hidden; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11mm; text-align: center; }
.logo { width: 62mm; }
h1 { max-width: 170mm; font-size: 34pt; font-weight: 700; line-height: 1.2; color: #1b4315; }
.frame { padding: 5mm; border: 2mm solid #1b4315; border-radius: 8mm; }
.frame img { display: block; width: 136mm; height: 136mm; }
.station { font-size: 15pt; font-weight: 500; color: #1f2937; }
.toolbar { position: fixed; inset: 12px 12px auto; display: flex; justify-content: flex-end; align-items: center; gap: 12px; }
.toolbar button { padding: 12px 22px; border: 0; border-radius: 12px; background: #1f7a36; color: #fff; font: 700 16px Poppins, Arial, sans-serif; cursor: pointer; }
.warning { padding: 10px 14px; border-radius: 12px; background: #fffbeb; color: #92400e; font-size: 14px; }
.warning[hidden] { display: none; }
[data-tema="laranja"] .logo { width: 40mm; }
[data-tema="laranja"] .frame { border-color: #e8731f; }
[data-tema="laranja"] .toolbar button { background: #e8731f; }
@media print { body { background: #fff; } .toolbar { display: none; } }
</style>
</head>
<body>
<div class="toolbar">
  <p class="warning" hidden>Atenção: este QR aponta para um endereço de teste. Não imprima para uso.</p>
  <button type="button">Imprimir</button>
</div>
<main class="sheet">
  <img class="logo" alt="Logo JFC">
  <h1>${BANNER_HEADLINE}</h1>
  <div class="frame"><img class="qr" alt="QR Code"></div>
  <p class="station"></p>
</main>
</body>
</html>`;
