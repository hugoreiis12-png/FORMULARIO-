import QRCode from 'qrcode';
import { BANNER_DOCUMENT } from './bannerTemplate';
import { TEMA } from './tema';

const PRINT_QR_OPTIONS = {
  // correção alta: o impresso continua legível com pequenos danos
  errorCorrectionLevel: 'Q',
  margin: 2,
  width: 1600,
  color: { dark: '#1B4315', light: '#FFFFFF' },
} as const;

const TEST_ADDRESS = /\/\/(localhost|127\.0\.0\.1)|\/version-test\//;

interface BannerData {
  formUrl: string;
  station: string;
  logoUrl: string;
}

async function fillBanner(page: Window, { formUrl, station, logoUrl }: BannerData) {
  const find = <T extends Element>(selector: string) => page.document.querySelector<T>(selector)!;
  const images = [find<HTMLImageElement>('.logo'), find<HTMLImageElement>('.qr')];
  page.document.documentElement.dataset.tema = TEMA;
  images[0].src = logoUrl;
  images[1].src = await QRCode.toDataURL(formUrl, PRINT_QR_OPTIONS);
  find('.station').textContent = station;
  find<HTMLElement>('.warning').hidden = !TEST_ADDRESS.test(formUrl);
  find<HTMLButtonElement>('button').onclick = () => page.print();
  // um logo que falhe não pode impedir a impressão do QR
  await Promise.allSettled(images.map((image) => image.decode()));
  await page.document.fonts.ready;
}

/** Abre o banner em nova aba e chama a impressão. Devolve false se o pop-up for bloqueado. */
export function openPrintBanner(data: BannerData): boolean {
  // precisa abrir antes de qualquer await, senão o navegador bloqueia
  const page = window.open('', '_blank');
  if (!page) return false;

  page.document.write(BANNER_DOCUMENT);
  page.document.close();
  fillBanner(page, data)
    .then(() => {
      page.focus();
      page.print();
    })
    .catch((error) => {
      console.error('Erro ao montar o banner:', error);
      page.document.body.textContent = 'Não foi possível montar o banner. Feche a aba e tente de novo.';
    });
  return true;
}
