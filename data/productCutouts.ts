import { Product } from '../types/store';

/**
 * Mapeia produtos da Apple para seus PNGs oficiais transparentes de estúdio
 * SOMENTE quando o modelo e a cor correspondem exatamente ao arquivo estático,
 * preservando sempre a foto autêntica de cada modelo/cor (ex.: iPad 11 Azul, iPhone Azul/Preto, etc.).
 */
export function resolveProductCutout(
  product?: { id?: string; nome?: string; imagem?: string } | Product | null
): string {
  if (!product) return '';
  const id = (product.id || '').toLowerCase();
  const name = (product.nome || '').toLowerCase();
  const img = product.imagem || '';

  // Se já for um arquivo cutout estático transparente
  if (img.startsWith('/apple-cutouts/')) {
    return img;
  }

  // 1. iPhone 18 Pro / 18 Pro Max (SOMENTE cor Bordô)
  if (
    (id.includes('ip18p') || id.includes('ip18-pro')) &&
    (id.includes('bordo') || name.includes('bordô') || name.includes('bordo'))
  ) {
    return '/apple-cutouts/ip18pm-bordo.png';
  }

  // 2. iPhone 17 Pro / Pro Max (cor correspondente)
  if (id.includes('ip17')) {
    if (id.includes('laranja') || name.includes('laranja')) {
      return '/apple-cutouts/ip17pm-laranja.png';
    }
    if (id.includes('silver') || name.includes('silver')) {
      return '/apple-cutouts/ip17pm-silver.png';
    }
  }

  // 3. Apple Watch (modelo e cor exatos)
  if (id === 'rr-apple-watch-ultra3-49-black') {
    return '/apple-cutouts/watch-ultra3-black.png';
  }
  if (id === 'rr-apple-watch-s12-42-dourado-bordo') {
    return '/apple-cutouts/watch-s12-bordo.png';
  }

  // 4. MacBook (modelo e cor exatos)
  if (id.includes('macbook-air-m5') && (id.includes('midnight') || name.includes('midnight'))) {
    return '/apple-cutouts/macbook-air-m5-midnight.png';
  }
  if (id.includes('macbook-neo') && (id.includes('citrus') || name.includes('citrus'))) {
    return '/apple-cutouts/macbook-neo-citrus.png';
  }

  // 5. iPad Pro M5 13" Preto (SOMENTE este modelo; iPad 11, iPad Air e iPad mini usam sua foto própria)
  if (id === 'rr-apple-ipadpro-m5-13-256-preto') {
    return '/apple-cutouts/ipad-pro-m5-13-preto.png';
  }

  // 6. AirPods (modelo e cor exatos)
  if (id === 'rr-apple-airpods-max2-azul') {
    return '/apple-cutouts/airpods-max2-azul.png';
  }
  if (id === 'rr-apple-airpods-pro-3') {
    return '/apple-cutouts/airpods-pro-3.png';
  }

  return img;
}
