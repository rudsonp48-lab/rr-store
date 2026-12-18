'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  ShoppingBag,
  X,
  RotateCcw,
  EyeOff,
  Grid2x2,
  Rows3,
  ArrowRight,
} from 'lucide-react';
import { CartItem, CategoryId, DFRegion, HeroBanner, Product } from '../types/store';
import { CATEGORIES, DF_REGIONS, formatBRL, formatInstallment, PRODUCTS } from '../data/mockData';
import FASTSHOP_GALLERY_JSON from '../data/fastshop_gallery.json';
const FASTSHOP_GALLERY = FASTSHOP_GALLERY_JSON as Record<string, string[]>;
import {
  getPureModelName,
  detectProductColor,
  extractStorageLabel,
} from '../data/productVariantUtils';
import TopBarAndHeader from '../components/TopBarAndHeader';
import HeroSection from '../components/HeroSection';
import BrandLogo, { BrandLogoKey } from '../components/BrandLogo';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import CartAndCheckoutDrawer from '../components/CartAndCheckoutDrawer';
import TrustAndTestimonials from '../components/TrustAndTestimonials';
import FooterAndFloatingWhatsApp from '../components/FooterAndFloatingWhatsApp';
import MotionReveal from '../components/MotionReveal';
import MobileBottomBar from '../components/MobileBottomBar';
import MobileStorefront from '../components/MobileStorefront';
import MobileFloatingNav, { MobileNavTab } from '../components/MobileFloatingNav';
import TradeInModal from '../components/TradeInModal';
import LiveSocialProofToast from '../components/LiveSocialProofToast';
import DeviceComparatorModal from '../components/DeviceComparatorModal';
import { loadStoreSettings, StockmasterItem } from '../lib/firebase';

type SortOption = 'destaques' | 'menor-preco' | 'maior-desconto' | 'melhor-avaliacao';
type QuickFilterId =
  | 'todos'
  | 'apple'
  | 'xiaomi'
  | 'realme'
  | 'samsung'
  | 'gamer'
  | 'jbl-audio'
  | 'smartwatches'
  | 'ssd';

// Cache da última versão publicada pelo painel (abre a loja instantaneamente na próxima visita)
const SETTINGS_CACHE_KEY = 'rr_store_settings_cache_v19';
const CURRENT_PRICE_CATALOG_VERSION = 17;

const APPLE_DEVICE_REGEX =
  /\b(iphone|ipad|macbook|imac|mac mini|apple watch|airpods|airtag|magic keyboard|magic mouse|magic trackpad|apple pencil|magsafe)\b/i;

function isAppleDeviceProduct(id: string, nome: string): boolean {
  if (id.startsWith('rr-apple-')) return true;
  if (/\b(cabo|capa|pel[ií]cula|carregador|suporte|adaptador|case)\b/i.test(nome)) return false;
  return APPLE_DEVICE_REGEX.test(nome);
}

const LOCAL_CURATED_MAP = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]));
const SOUSA_IMAGE_URLS = new Set(
  PRODUCTS.filter((p) => p.id.startsWith('sousa-')).map((p) => p.imagem)
);

function normalizeDuoText(text?: string): string {
  return (text || '').replace(/\biphone\s*18\s*duo\b/gi, 'iPhone Duo');
}

function fixMismatchedAppleImage(nome: string, img: string): string {
  const n = (nome || '').toLowerCase();
  const isIphoneImg = /(2154628|5582702|5582713|5582719|5582728|5582771|5582858|5411081)/.test(img || '');
  const isIpadImg = /(5160866|5160798|5395689|5396762|5395853|5395826)/.test(img || '');

  if (/\b(magic\s*keyboard|teclado)\b/i.test(n) && (isIphoneImg || isIpadImg)) {
    return 'https://fastshopbr.vteximg.com.br/arquivos/ids/5115786/0_951e9d0f-363d-4261-97df-6b0dc1108ca5.jpeg.jpg?v=639180221821330000';
  }
  if (/\bipad\b/i.test(n) && !/\b(keyboard|teclado)\b/i.test(n) && (isIphoneImg || /5170323/.test(img || ''))) {
    if (/11[ªa]?\s*gera|ipad\s*11\b|a16/i.test(n) && n.includes('azul')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5409289/0_0_67dcb5c42954dd4c582455f3.jpg';
    }
    if (n.includes('mini')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5395853/0_0_675b42cf447c42f8bd09ec97.jpg?v=639217374222870000';
    }
    if (n.includes('air') && n.includes('azul')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5396762/0_0_67dcb5c72954dd4c58245619.jpg?v=639217400428900000';
    }
    if (n.includes('air')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5395689/0_0_67dcb5c52954dd4c582455fd.jpg?v=639217367461330000';
    }
    if (n.includes('rosa')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5395619/0_0_67dcb5c52954dd4c58245605.jpg?v=639217365810770000';
    }
    if (n.includes('branco') || n.includes('silver')) {
      return 'https://fastshopbr.vtexassets.com/arquivos/ids/5160798/0_0_675b42be447c42f8bd09eb01.jpg?v=639183781439670000';
    }
    return 'https://fastshopbr.vtexassets.com/arquivos/ids/5160866/0_0_675b42c4447c42f8bd09eb7d.jpg?v=639183784983530000';
  }
  if (/\bwatch\b/i.test(n) && isIphoneImg) {
    return 'https://fastshopbr.vtexassets.com/arquivos/ids/5646899/0_e4fcd6ff-2904-4ccd-beee-d17f3b4d7939.jpeg.jpg?v=639263774609300000';
  }
  if (/\bmacbook\b/i.test(n) && isIphoneImg) {
    return 'https://fastshopbr.vteximg.com.br/arquivos/ids/5396122/0_db925313-5501-4b17-ac3a-df463898ac2d.jpeg.jpg?v=639217382602570000';
  }
  return img;
}

function mergeWithVerifiedCatalog(cloudProducts: Product[]): Product[] {
  const seen = new Set<string>();
  const uniqueCloud = cloudProducts.filter((cp) => {
    if (!cp?.id || cp.id === 'rr-apple-airtag-2pack') return false;
    if (seen.has(cp.id)) return false;
    seen.add(cp.id);
    return true;
  });

  const sanitizedCloud = uniqueCloud.map((cp) => {
    const local = LOCAL_CURATED_MAP.get(cp.id);
    const hasCurrentPriceVersion =
      (cp as Product & { priceCatalogVersion?: number }).priceCatalogVersion ===
      CURRENT_PRICE_CATALOG_VERSION;
    const isApple = cp.id.startsWith('rr-apple-');

    const isCustomFirebaseImg = cp.imagem?.includes('firebasestorage.googleapis.com');
    const isStaleSousaOnApple = isApple && SOUSA_IMAGE_URLS.has(cp.imagem);
    const chosenImg =
      local && (isApple || cp.id.startsWith('sousa-')) && !isCustomFirebaseImg
        ? local.imagem
        : isStaleSousaOnApple
        ? local?.imagem || 'https://fastshopbr.vtexassets.com/arquivos/ids/5582702/17892121899730.jpg?v=639248107988200000'
        : cp.imagem || local?.imagem || '';

    const safeCloudImg = fixMismatchedAppleImage(
      local?.nome || cp.nome,
      chosenImg.replace(/^http:\/\//i, 'https://')
    );

    // Para produtos Apple curados: se o documento na nuvem for anterior à versão 15
    // (ex: preços antigos com * 0.95 ou lista anterior), usa o preço integral atualizado da lista oficial
    const useLocalOfficialPrice = isApple && !!local && !hasCurrentPriceVersion;

    const livePrice = useLocalOfficialPrice
      ? local!.precoPor
      : cp.precoPor > 0
      ? cp.precoPor
      : local?.precoPor || local?.precoPix || 0;
    const livePix = useLocalOfficialPrice
      ? local!.precoPix
      : cp.precoPix > 0
      ? cp.precoPix
      : livePrice;
    const liveDe = useLocalOfficialPrice
      ? local!.precoDe
      : cp.precoDe > livePrice
      ? cp.precoDe
      : Math.round(livePrice * 1.15);
    const parcelas = livePrice >= 200 ? 12 : livePrice >= 80 ? 6 : 3;
    const cleanParcelamento = formatInstallment(livePrice, parcelas);

    return {
      ...(local || {}),
      ...cp,
      nome: normalizeDuoText(local?.nome || cp.nome),
      imagem: safeCloudImg,
      gallery: local?.gallery || cp.gallery || FASTSHOP_GALLERY[cp.id],
      descricao: normalizeDuoText(local?.descricao || cp.descricao),
      precoDe: liveDe,
      precoPor: livePrice,
      precoPix: livePix,
      maxParcelasSemJuros: parcelas,
      parcelamento: cleanParcelamento,
      estoque: useLocalOfficialPrice
        ? local!.estoque
        : typeof cp.estoque === 'number'
        ? cp.estoque
        : local?.estoque ?? 5,
    };
  });

  const cloudById = new Map<string, Product>(sanitizedCloud.map((p) => [p.id, p]));
  const localIds = new Set<string>(PRODUCTS.map((p) => p.id));
  const canonicalMerged = PRODUCTS.map((p) => cloudById.get(p.id) || p);
  const newCloudOnly = sanitizedCloud
    .filter((p) => {
      if (localIds.has(p.id)) return false;
      // Remove duplicados antigos de dispositivos Apple vindos do StockMaster (sm-*)
      if (p.id.startsWith('sm-') && isAppleDeviceProduct(p.id, p.nome)) return false;
      return true;
    })
    .map((p) => {
      const hasCurrVer =
        (p as Product & { priceCatalogVersion?: number }).priceCatalogVersion ===
        CURRENT_PRICE_CATALOG_VERSION;
      // Qualquer dispositivo Apple de versão antiga fora da lista atual fica "Em falta"
      if (!hasCurrVer && isAppleDeviceProduct(p.id, p.nome)) {
        return { ...p, estoque: 0 };
      }
      return p;
    });
  return [...newCloudOnly, ...canonicalMerged];
}

/**
 * StockMaster é a fonte da verdade dos preços da RR: o valor publicado lá (storefrontPrice) vale
 * integralmente na vitrine. Itens com o mesmo id/SKU/variante atualizam preço e estoque; itens novos entram.
 */
function applyStockmaster(base: Product[], items: StockmasterItem[]): Product[] {
  const norm = (v?: string) => (v || '').trim().toLowerCase();
  const bySmId = new Map(base.map((p) => [norm(p.id), p]));
  const byVariantKey = new Map<string, Product>();
  for (const p of base) {
    const modelKey = getPureModelName(p.nome).toLowerCase();
    const storageKey = (extractStorageLabel(p.nome) || '').toLowerCase();
    const colorKey = (detectProductColor(p)?.id || '').toLowerCase();
    const key = `${modelKey}|${storageKey}|${colorKey}`;
    if (!byVariantKey.has(key)) {
      byVariantKey.set(key, p);
    }
  }
  const result = new Map<string, Product>(base.map((p) => [p.id, p]));

  for (const it of items) {
    if (!it || !(it.preco > 0)) continue;
    const hasCurrentSyncVersion =
      (it as StockmasterItem & { syncVersion?: number }).syncVersion ===
      CURRENT_PRICE_CATALOG_VERSION;
    const cleanName = normalizeDuoText(it.nome);
    const smId = `sm-${it.id}`;
    const fakeProdForMatch: Product = {
      id: smId,
      nome: cleanName,
      categoria: 'Eletrônicos & Smartphones',
      precoDe: it.preco,
      precoPor: it.preco,
      precoPix: it.preco,
      parcelamento: '',
      maxParcelasSemJuros: 12,
      avaliacao: 5,
      avaliacoesCount: 12,
      tag: 'Novidade',
      imagem: it.imagem || '',
      descricao: cleanName,
      estoque: it.estoque,
    };
    const variantKey = `${getPureModelName(cleanName).toLowerCase()}|${(
      extractStorageLabel(cleanName) || ''
    ).toLowerCase()}|${(detectProductColor(fakeProdForMatch)?.id || '').toLowerCase()}`;

    const match =
      bySmId.get(norm(smId)) ||
      (it.sku ? bySmId.get(norm(it.sku)) : undefined) ||
      byVariantKey.get(variantKey);

    // A lista oficial Apple (WhatsApp / Painel Admin) é a única fonte de verdade para dispositivos Apple:
    // o StockMaster não cria nem reativa iPhones/Apple fora da lista oficial.
    if (isAppleDeviceProduct(match?.id || smId, cleanName)) {
      continue;
    }

    if (it.ativo === false || it.estoque <= 0) {
      if (match && match.id.startsWith('sm-')) {
        result.delete(match.id);
      } else if (match) {
        result.set(match.id, { ...match, estoque: 0 });
      }
      continue;
    }
    const parcelas = it.preco >= 200 ? 12 : it.preco >= 80 ? 6 : 3;
    if (match) {
      result.set(match.id, {
        ...match,
        nome: normalizeDuoText(match.nome),
        precoDe: Math.max(match.precoDe || it.preco, Math.round(it.preco * 1.12)),
        precoPor: it.preco,
        precoPix: it.preco,
        parcelamento: formatInstallment(it.preco, parcelas),
        estoque: it.estoque,
        imagem: fixMismatchedAppleImage(
          match.nome,
          match.id.startsWith('rr-apple-') ? match.imagem || it.imagem || '' : it.imagem || match.imagem
        ),
      });
    } else {
      result.set(smId, {
        id: smId,
        nome: cleanName,
        categoria: (it.categoria as Product['categoria']) || 'Eletrônicos & Smartphones',
        precoDe: Math.round(it.preco * 1.12),
        precoPor: it.preco,
        precoPix: it.preco,
        parcelamento: formatInstallment(it.preco, parcelas),
        maxParcelasSemJuros: parcelas,
        avaliacao: 5,
        avaliacoesCount: 12,
        tag: 'Novidade',
        imagem: fixMismatchedAppleImage(cleanName, it.imagem || ''),
        descricao: `${cleanName} — disponível em Brasília-DF com entrega rápida via Motoboy Express.`,
        estoque: it.estoque,
      });
    }
  }
  return Array.from(result.values());
}

function matchesQuickFilter(product: Product, filterId: QuickFilterId): boolean {
  if (filterId === 'todos') return true;
  const name = product.nome.toLowerCase();
  const text = `${product.nome} ${product.descricao}`.toLowerCase();

  switch (filterId) {
    case 'apple':
      return (
        product.id.startsWith('rr-apple-') ||
        /\b(iphone|ipad|macbook|imac|mac mini|airpods|airtag|apple watch|magic mouse|magic keyboard|apple pencil|magsafe|cabo usb-c apple|fonte 20w apple|adaptador lightning)\b/i.test(
          name
        )
      );
    case 'xiaomi':
      return /\b(xiaomi|redmi|poco|mi tv)\b/i.test(name);
    case 'realme':
      return /\brealme\b/i.test(name);
    case 'samsung':
      return /\b(samsung|galaxy)\b/i.test(name);
    case 'gamer':
      return /\b(ps5|playstation|dualsense|gamer|joystick|controle|mouse gamer|teclado mec[aâ]nico|headset)\b/i.test(
        text
      );
    case 'jbl-audio':
      return /\b(jbl|airpods|buds|headphone|fone|caixa de som|speaker|microfone|boombox|partybox)\b/i.test(
        name
      );
    case 'smartwatches':
      return /\b(smartwatch|apple watch|amazfit|haylou|rel[oó]gio)\b/i.test(name);
    case 'ssd':
      return /\b(ssd|nvme|sandisk|kingston|case\s*(gaveta|hd))|sata/i.test(name);
    default:
      return true;
  }
}

export interface SubFilterChip {
  id: string;
  label: string;
  brand: BrandLogoKey;
  match: (product: Product) => boolean;
}

const SUB_FILTERS_BY_TOPIC: Record<Exclude<QuickFilterId, 'todos'>, SubFilterChip[]> = {
  apple: [
    { id: 'all', label: 'Tudo Apple', brand: 'apple', match: () => true },
    {
      id: 'iphones',
      label: 'iPhones',
      brand: 'apple',
      match: (p) => /\biphone\b/i.test(p.nome),
    },
    {
      id: 'ipads',
      label: 'iPads',
      brand: 'apple',
      match: (p) => /\bipad\b/i.test(p.nome) && !/\b(magic keyboard|pencil)\b/i.test(p.nome),
    },
    {
      id: 'imacs-macbooks',
      label: 'iMacs & MacBooks',
      brand: 'apple',
      match: (p) => /\b(macbook|imac|mac mini)\b/i.test(p.nome),
    },
    {
      id: 'airpods',
      label: 'AirPods',
      brand: 'apple',
      match: (p) => /\bairpods\b/i.test(p.nome),
    },
    {
      id: 'apple-watch',
      label: 'Apple Watch',
      brand: 'apple',
      match: (p) => /\bapple watch\b/i.test(p.nome),
    },
    {
      id: 'acessorios-apple',
      label: 'Acessórios Apple',
      brand: 'apple',
      match: (p) =>
        /\b(magic mouse|magic keyboard|apple pencil|airtag|magsafe|fonte|cabo|carregador|adaptador)\b/i.test(
          p.nome
        ),
    },
  ],
  xiaomi: [
    { id: 'all', label: 'Tudo Xiaomi', brand: 'xiaomi', match: () => true },
    {
      id: 'redmi-note',
      label: 'Linha Redmi Note',
      brand: 'xiaomi',
      match: (p) => /\b(redmi note|xiaomi note)\b/i.test(p.nome),
    },
    {
      id: 'redmi',
      label: 'Linha Redmi',
      brand: 'xiaomi',
      match: (p) => /\bredmi\b/i.test(p.nome) && !/\bredmi note\b/i.test(p.nome) && !/\bbuds\b/i.test(p.nome),
    },
    {
      id: 'poco',
      label: 'Linha Poco',
      brand: 'poco',
      match: (p) => /\bpoco\b/i.test(p.nome),
    },
    {
      id: 'xiaomi-ecossistema',
      label: 'Áudio, TV & Smart',
      brand: 'xiaomi',
      match: (p) => /\b(mi tv|buds|band|watch)\b/i.test(p.nome),
    },
  ],
  realme: [
    { id: 'all', label: 'Tudo Realme', brand: 'realme', match: () => true },
    {
      id: 'realme-note',
      label: 'Realme Note',
      brand: 'realme',
      match: (p) => /\brealme note\b/i.test(p.nome),
    },
    {
      id: 'realme-c',
      label: 'Linha Realme C',
      brand: 'realme',
      match: (p) => /\brealme c\d+/i.test(p.nome),
    },
    {
      id: 'realme-audio',
      label: 'Realme Buds & Áudio',
      brand: 'realme',
      match: (p) => /\b(buds|fone)\b/i.test(p.nome),
    },
  ],
  samsung: [
    { id: 'all', label: 'Tudo Samsung', brand: 'samsung', match: () => true },
    {
      id: 'galaxy-5g',
      label: 'Galaxy 5G',
      brand: 'samsung',
      match: (p) => /\b5g\b/i.test(p.nome),
    },
    {
      id: 'galaxy-a',
      label: 'Linha Galaxy A',
      brand: 'samsung',
      match: (p) => /\bgalaxy a\d+/i.test(p.nome),
    },
  ],
  gamer: [
    { id: 'all', label: 'Tudo Gamer', brand: 'gamer', match: () => true },
    {
      id: 'ps5-controles',
      label: 'PS5 & Controles',
      brand: 'gamer',
      match: (p) => /\b(ps5|playstation|dualsense|controle|joystick)\b/i.test(p.nome) && !/\bbase\b/i.test(p.nome),
    },
    {
      id: 'bases-console',
      label: 'Bases & Acessórios PS5',
      brand: 'gamer',
      match: (p) => /\b(base|carregamento|suporte|cooler)\b/i.test(`${p.nome} ${p.descricao}`),
    },
    {
      id: 'headsets-gamer',
      label: 'Headsets & Áudio Gamer',
      brand: 'gamer',
      match: (p) => /\b(headset|fone gamer|quantum)\b/i.test(`${p.nome} ${p.descricao}`),
    },
    {
      id: 'perifericos-pc',
      label: 'Mouse, Teclado & PC',
      brand: 'gamer',
      match: (p) => /\b(mouse|teclado|rgb|mec[aâ]nico)\b/i.test(`${p.nome} ${p.descricao}`),
    },
  ],
  'jbl-audio': [
    { id: 'all', label: 'Tudo JBL & Áudio', brand: 'jbl-audio', match: () => true },
    {
      id: 'caixas-jbl',
      label: 'Caixas JBL & Speakers',
      brand: 'jbl-audio',
      match: (p) => /\b(flip|charge|go|xtreme|boombox|partybox|caixa de som|speaker)\b/i.test(p.nome),
    },
    {
      id: 'fones-tws',
      label: 'Fones Sem Fio & TWS',
      brand: 'jbl-audio',
      match: (p) => /\b(airpods|buds|wave|tws|in-ear)\b/i.test(`${p.nome} ${p.descricao}`),
    },
    {
      id: 'headphones',
      label: 'Headphones & Headsets',
      brand: 'jbl-audio',
      match: (p) => /\b(tune|headphone|headset|quantum)\b/i.test(`${p.nome} ${p.descricao}`),
    },
    {
      id: 'microfones',
      label: 'Microfones & Estúdio',
      brand: 'jbl-audio',
      match: (p) => /\b(microfone|lapela)\b/i.test(`${p.nome} ${p.descricao}`),
    },
  ],
  smartwatches: [
    { id: 'all', label: 'Todos Smartwatches', brand: 'smartwatches', match: () => true },
    {
      id: 'watch-apple',
      label: 'Apple Watch',
      brand: 'apple',
      match: (p) => /\bapple watch\b/i.test(p.nome),
    },
    {
      id: 'watch-amazfit',
      label: 'Amazfit',
      brand: 'amazfit',
      match: (p) => /\bamazfit\b/i.test(p.nome),
    },
    {
      id: 'watch-haylou',
      label: 'Haylou',
      brand: 'haylou',
      match: (p) => /\bhaylou\b/i.test(p.nome),
    },
  ],
  ssd: [
    { id: 'all', label: 'Tudo Armazenamento', brand: 'ssd', match: () => true },
    {
      id: 'ssd-sandisk',
      label: 'SSD SanDisk',
      brand: 'sandisk',
      match: (p) => /\bsandisk\b/i.test(p.nome),
    },
    {
      id: 'ssd-kingston',
      label: 'SSD Kingston',
      brand: 'kingston',
      match: (p) => /\bkingston\b/i.test(p.nome),
    },
    {
      id: 'cases-nvme',
      label: 'Cases & Gavetas NVMe',
      brand: 'ssd',
      match: (p) => /\b(case|gaveta|nvme)\b/i.test(p.nome),
    },
  ],
};

function matchesSubFilter(product: Product, topic: QuickFilterId, subId: string): boolean {
  if (topic === 'todos' || subId === 'all') return true;
  const subList = SUB_FILTERS_BY_TOPIC[topic];
  const found = subList?.find((s) => s.id === subId);
  return found ? found.match(product) : true;
}

const QUICK_FILTER_CHIPS: { id: QuickFilterId; label: string; brand: BrandLogoKey }[] = [
  { id: 'todos', label: 'Todos', brand: 'todos' },
  { id: 'apple', label: 'Apple', brand: 'apple' },
  { id: 'xiaomi', label: 'Xiaomi', brand: 'xiaomi' },
  { id: 'realme', label: 'Realme', brand: 'realme' },
  { id: 'samsung', label: 'Samsung', brand: 'samsung' },
  { id: 'gamer', label: 'Gamer', brand: 'gamer' },
  { id: 'jbl-audio', label: 'JBL', brand: 'jbl-audio' },
  { id: 'smartwatches', label: 'Smartwatches', brand: 'smartwatches' },
  { id: 'ssd', label: 'SSD & Memória', brand: 'ssd' },
];

function prioritizeAppleProducts(list: Product[]): Product[] {
  const apple = list.filter((p) => p.id.startsWith('rr-apple-'));
  const others = list.filter((p) => !p.id.startsWith('rr-apple-'));
  return [...apple, ...others];
}

export default function RRStorePage() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [regions, setRegions] = useState<DFRegion[]>(DF_REGIONS);
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('Todos');
  const [quickFilter, setQuickFilter] = useState<QuickFilterId>('todos');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('destaques');
  const [selectedRegion, setSelectedRegion] = useState<DFRegion>(DF_REGIONS[0]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toastProduct, setToastProduct] = useState<Product | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [mobileColumns, setMobileColumns] = useState<1 | 2>(2);

  // Estados dos Novos Módulos de Conversão & UX
  const [isTradeInOpen, setIsTradeInOpen] = useState<boolean>(false);
  const [tradeInTargetProduct, setTradeInTargetProduct] = useState<Product | null>(null);
  const [isComparatorOpen, setIsComparatorOpen] = useState<boolean>(false);
  const [comparatorProductA, setComparatorProductA] = useState<Product | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(32);
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);

  const handleOpenTradeIn = (product?: Product) => {
    setTradeInTargetProduct(product || null);
    setIsTradeInOpen(true);
  };

  const handleOpenComparator = (product?: Product) => {
    setComparatorProductA(product || null);
    setIsComparatorOpen(true);
  };

  // Carrega preferências locais e, em seguida, o catálogo/fretes/banners publicados no Firestore
  useEffect(() => {
    let currentRegions = DF_REGIONS;
    try {
      // Limpa dados de quando o painel ficava dentro do site (edições locais não valem mais)
      localStorage.removeItem('rr_store_products_v1');
      localStorage.removeItem('rr_store_regions_list_v1');
      localStorage.removeItem('rr_store_orders_v1');
      localStorage.removeItem('rr_store_settings_cache_v2');
      localStorage.removeItem('rr_store_settings_cache_v3');
      localStorage.removeItem('rr_store_settings_cache_v4');
      localStorage.removeItem('rr_store_settings_cache_v5');
      localStorage.removeItem('rr_store_settings_cache_v15');
      localStorage.removeItem('rr_store_settings_cache_v16');
      localStorage.removeItem('rr_store_settings_cache_v17');
      localStorage.removeItem('rr_store_settings_cache_v18');

      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          const merged = mergeWithVerifiedCatalog(parsed.products);
          setProducts(prioritizeAppleProducts(merged));
        }
        if (Array.isArray(parsed.regions) && parsed.regions.length > 0) {
          currentRegions = parsed.regions;
          setRegions(parsed.regions);
        }
        if (Array.isArray(parsed.banners)) {
          setBanners(parsed.banners);
        }
      }

      const savedCart = localStorage.getItem('rr_store_cart_v1');
      if (savedCart) {
        setCartItems(JSON.parse(savedCart));
      }

      const savedRegionId = localStorage.getItem('rr_store_region_v1');
      if (savedRegionId) {
        const found = currentRegions.find((r) => r.id === savedRegionId);
        if (found) setSelectedRegion(found);
      }

      localStorage.removeItem('rr_store_reduced_motion_v1');
      document.documentElement.classList.remove('reduced-motion');
    } catch {
      // Ignore storage errors
    }

    const syncWithSupplierAndCloud = async () => {
      try {
        const [cloudResult, supplierResult] = await Promise.allSettled([
          loadStoreSettings(),
          fetch('/api/supplier-sync', {
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
          }).then(async (res) => (res.ok ? res.json() : null)),
        ]);

        const cloud =
          cloudResult.status === 'fulfilled'
            ? cloudResult.value
            : { products: null, regions: null, banners: null, stockmaster: null };

        let baseProducts = PRODUCTS;
        if (cloud.products && cloud.products.length > 0) {
          baseProducts = mergeWithVerifiedCatalog(cloud.products);
        }

        // Mescla produtos sincronizados da Souza Eletrônicos e GSM Digital
        try {
          const supplierData =
            supplierResult.status === 'fulfilled' ? supplierResult.value : null;
          if (supplierData && Array.isArray(supplierData.products) && supplierData.products.length > 0) {
              const supplierMap = new Map<string, Product>(
                supplierData.products.map((p: Product) => [p.id, p])
              );
              // Atualiza preço, foto e estoque dos itens GSM Digital e adiciona novos produtos do fornecedor
              const updatedExisting = baseProducts.map((p) => {
                const live = supplierMap.get(p.id);
                if (!live) return p;
                supplierMap.delete(p.id);
                return {
                  ...p,
                  nome: live.nome,
                  precoDe: live.precoDe,
                  precoPor: live.precoPor,
                  precoPix: live.precoPix,
                  parcelamento: live.parcelamento,
                  imagem: live.imagem || p.imagem,
                  estoque: live.estoque,
                };
              });
              const newFromSupplier = Array.from(supplierMap.values());
              baseProducts = [...updatedExisting, ...newFromSupplier];

              const liveIds = new Set<string>(supplierData.products.map((p: Product) => p.id));
              if ((supplierData.gsm ?? 0) > 500) {
                baseProducts = baseProducts.filter((p) => !p.id.startsWith('gsm-') || liveIds.has(p.id));
              }
              if ((supplierData.sousa ?? 0) > 10) {
                baseProducts = baseProducts.filter((p) => !p.id.startsWith('sousa-') || liveIds.has(p.id));
              }
          }
        } catch {
          // Fallback silencioso para o catálogo local/cloud
        }

        if (cloud.stockmaster && cloud.stockmaster.length > 0) {
          baseProducts = applyStockmaster(baseProducts, cloud.stockmaster);
        }

        baseProducts = prioritizeAppleProducts(baseProducts);
        setProducts(baseProducts);
        setCartItems((prev) =>
          prev.map((item) => ({
            ...item,
            product: baseProducts.find((p) => p.id === item.product.id) || item.product,
          }))
        );

        if (cloud.regions) {
          setRegions(cloud.regions);
          setSelectedRegion((prev) => cloud.regions!.find((r) => r.id === prev.id) || prev);
        }
        if (cloud.banners) setBanners(cloud.banners);
        try {
          localStorage.setItem(
            SETTINGS_CACHE_KEY,
            JSON.stringify({ ...cloud, products: baseProducts })
          );
        } catch {
          // Ignore
        }
      } catch {
        // Ignore
      }
    };

    // Sincronização em segundo plano não-bloqueante: a vitrine abre imediatamente
    const initialSyncTimer = setTimeout(() => {
      void syncWithSupplierAndCloud();
    }, 400);

    const interval = setInterval(() => {
      void syncWithSupplierAndCloud();
    }, 5 * 60 * 1000);

    return () => {
      clearTimeout(initialSyncTimer);
      clearInterval(interval);
    };
  }, []);

  const toggleReducedMotion = () => {
    setReducedMotion((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('reduced-motion');
      } else {
        document.documentElement.classList.remove('reduced-motion');
      }
      try {
        localStorage.setItem('rr_store_reduced_motion_v1', String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  // Salvar carrinho sempre que atualizar
  useEffect(() => {
    try {
      localStorage.setItem('rr_store_cart_v1', JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  const handleSelectRegion = (region: DFRegion) => {
    setSelectedRegion(region);
    try {
      localStorage.setItem('rr_store_region_v1', region.id);
    } catch {
      // Ignore
    }
  };

  // Filtragem e Ordenação Inteligente em Tempo Real
  const filteredProducts = useMemo(() => {
    const normalizeText = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const query = normalizeText(searchQuery.trim());
    const queryTokens = query ? query.split(/\s+/).filter(Boolean) : [];

    const list = products.filter((product) => {
      if (queryTokens.length > 0) {
        // Na busca textual, pesquisa em TODO o catálogo sem bloquear por aba/filtro ativo
        const haystack = normalizeText(
          `${product.nome} ${product.categoria} ${product.descricao} ${product.tag}`
        );
        return queryTokens.every((token) => haystack.includes(token));
      }

      const matchesCategory =
        selectedCategory === 'Todos' || product.categoria === selectedCategory;

      if (!matchesCategory) return false;
      if (!matchesQuickFilter(product, quickFilter)) return false;
      if (!matchesSubFilter(product, quickFilter, subFilter)) return false;
      return true;
    });

    let sorted = list;
    if (sortBy === 'menor-preco') {
      sorted = [...list].sort((a, b) => a.precoPix - b.precoPix);
    } else if (sortBy === 'maior-desconto') {
      sorted = [...list].sort(
        (a, b) =>
          (b.precoDe - b.precoPix) / b.precoDe - (a.precoDe - a.precoPix) / a.precoDe
      );
    } else if (sortBy === 'melhor-avaliacao') {
      sorted = [...list].sort(
        (a, b) => b.avaliacao - a.avaliacao || b.avaliacoesCount - a.avaliacoesCount
      );
    }

    // Agrupa variantes (cores e capacidades) em 1 único card por modelo na vitrine
    const groupedMap = new Map<string, Product>();
    for (const item of sorted) {
      const modelKey = getPureModelName(item.nome).toLowerCase() || item.id;
      const existing = groupedMap.get(modelKey);
      if (!existing) {
        groupedMap.set(modelKey, item);
      } else if (existing.estoque <= 0 && item.estoque > 0) {
        // Prefere iniciar o card com uma variante que tenha estoque disponível
        groupedMap.set(modelKey, item);
      }
    }

    const grouped = Array.from(groupedMap.values());
    if (sortBy === 'destaques') {
      // Mantém Apple no topo, exibindo disponíveis primeiro e os "Em falta" (riscados) logo em seguida
      grouped.sort((a, b) => {
        const aApple = a.id.startsWith('rr-apple-') ? 1 : 0;
        const bApple = b.id.startsWith('rr-apple-') ? 1 : 0;
        if (aApple !== bApple) return bApple - aApple;
        const aIn = a.estoque > 0 ? 1 : 0;
        const bIn = b.estoque > 0 ? 1 : 0;
        return bIn - aIn;
      });
    }
    return grouped;
  }, [products, selectedCategory, quickFilter, subFilter, searchQuery, sortBy]);

  // Reseta paginação quando o usuário muda filtros ou busca
  useEffect(() => {
    setVisibleCount(32);
  }, [selectedCategory, quickFilter, subFilter, searchQuery, sortBy]);

  // Contagem de produtos por filtro rápido (compartilhada entre Mobile e Desktop)
  const quickFilterCounts = useMemo(() => {
    const counts: Record<string, number> = { todos: products.length };
    for (const chip of QUICK_FILTER_CHIPS) {
      counts[chip.id] = products.filter((p) => matchesQuickFilter(p, chip.id)).length;
    }
    return counts;
  }, [products]);

  // Produtos visíveis na tela (carregamento instantâneo de 32 itens e expansão sob demanda)
  const visibleProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleCount);
  }, [filteredProducts, visibleCount]);

  // Observer para carregar mais produtos automaticamente ao rolar próximo ao fim da lista
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + 32, filteredProducts.length));
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredProducts.length]);

  // Funções do Carrinho
  const handleAddToCart = (product: Product, qty: number = 1) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qty,
        };
        return updated;
      }
      return [...prev, { product, quantity: qty }];
    });

    setToastProduct(product);
    setSelectedProduct(null);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const cartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotalPix = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.product.precoPix * item.quantity, 0),
    [cartItems]
  );

  const cartSubtotalRaw = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.product.precoPor * item.quantity, 0),
    [cartItems]
  );

  const activeCategoryObj = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0],
    [selectedCategory]
  );

  const scrollToCatalog = () => {
    const el = document.getElementById('catalogo-produtos');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToDepartments = () => {
    const el = document.getElementById('catalogo-produtos');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const focusMobileSearch = () => {
    const input = document.getElementById('rr-mobile-search-input') as HTMLInputElement | null;
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8FE] lg:bg-[#0A0A0A]">
      {/* Experiência Mobile Exclusiva (< 1024px) */}
      <MobileStorefront
        products={products}
        filteredProducts={filteredProducts}
        visibleProducts={visibleProducts}
        visibleCount={visibleCount}
        onLoadMore={() =>
          setVisibleCount((prev) => Math.min(prev + 32, filteredProducts.length))
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        quickFilter={quickFilter}
        onSelectQuickFilter={(id) => {
          setQuickFilter(id);
          setSubFilter('all');
          setSelectedCategory('Todos');
        }}
        onSelectCategory={setSelectedCategory}
        sortBy={sortBy}
        onSortChange={setSortBy}
        selectedRegion={selectedRegion}
        onSelectRegion={handleSelectRegion}
        regions={regions}
        cartCount={cartCount}
        cartSubtotalPix={cartSubtotalPix}
        onOpenCart={() => setIsCartOpen(true)}
        onSelectProduct={setSelectedProduct}
        onOpenTradeIn={handleOpenTradeIn}
        onOpenComparator={() => handleOpenComparator()}
        isMenuOpen={isMobileMenuOpen}
        onMenuOpenChange={setIsMobileMenuOpen}
        filterCounts={quickFilterCounts}
      />

      {/* Experiência PC / Desktop Intacta (>= 1024px) */}
      <div className="hidden lg:flex lg:flex-col flex-1">
      {/* 2.1 Top Bar & Sticky Header */}
      <TopBarAndHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedRegion={selectedRegion}
        onSelectRegion={handleSelectRegion}
        cartCount={cartCount}
        cartSubtotal={cartSubtotalPix}
        onOpenCart={() => setIsCartOpen(true)}
        regions={regions}
      />

      {/* 2.2 Hero Section Compactada + Super Banner (imagens gerenciadas no painel externo) */}
      <HeroSection
        selectedRegion={selectedRegion}
        onExploreClick={scrollToCatalog}
        onAddToCart={handleAddToCart}
        onSelectProduct={setSelectedProduct}
        products={products}
        banners={banners}
      />

      {/* 3. Área Principal de Produtos (Background Secundário #F8F9FA / #FFFFFF para Leitura Perfeita) */}
      <main id="catalogo-produtos" className="flex-1 bg-[#F8F9FA] text-[#0A0A0A] py-6 sm:py-14">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Tópicos de Conversão Premium & Alta Performance UX */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-6 sm:mb-8">
            {/* Tópico 1: Trade-In (Seu Usado como Entrada) */}
            <div
              onClick={() => handleOpenTradeIn()}
              className="border-gradient grid-corners group relative overflow-hidden rounded-2xl bg-[#0B0B0F] p-5 sm:p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 border border-white/5"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 92% 18%, rgba(192, 132, 252, 0.12) 0%, rgba(11, 11, 15, 0) 65%)',
              }}
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C084FC] animate-pulse shadow-[0_0_8px_#C084FC]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#D8B4FE]">
                    Trade-In Oficial • Avaliação DF
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug">
                  Dê seu smartphone usado na troca
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-md">
                  Avaliamos seu iPhone, Samsung ou Xiaomi na hora com desconto imediato no novo aparelho lacrado.
                </p>
              </div>

              <div className="shrink-0 pt-1 sm:pt-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenTradeIn();
                  }}
                  className="animated-button"
                  style={
                    {
                      '--btn-accent': '#C084FC',
                      '--btn-accent-glow': 'rgba(192, 132, 252, 0.4)',
                    } as React.CSSProperties
                  }
                  aria-label="Simular avaliação do usado"
                >
                  <svg viewBox="0 0 24 24" className="arr-2" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
                  </svg>
                  <span className="text">Simular Troca</span>
                  <span className="circle" />
                  <svg viewBox="0 0 24 24" className="arr-1" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Tópico 2: Comparador de Modelos */}
            <div
              onClick={() => handleOpenComparator()}
              className="border-gradient grid-corners group relative overflow-hidden rounded-2xl bg-[#090D0B] p-5 sm:p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 border border-white/5"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 92% 18%, rgba(163, 230, 53, 0.12) 0%, rgba(9, 13, 11, 0) 65%)',
              }}
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-greenyellow animate-pulse shadow-[0_0_8px_greenyellow]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#BEF264]">
                    Comparador Lado a Lado
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug">
                  Compare especificações técnicas
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-md">
                  Analise processador, câmeras, bateria e valores reais lado a lado para tomar a decisão perfeita.
                </p>
              </div>

              <div className="shrink-0 pt-1 sm:pt-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenComparator();
                  }}
                  className="animated-button"
                  style={
                    {
                      '--btn-accent': 'greenyellow',
                      '--btn-accent-glow': 'rgba(173, 255, 47, 0.4)',
                    } as React.CSSProperties
                  }
                  aria-label="Abrir comparador técnico de modelos"
                >
                  <svg viewBox="0 0 24 24" className="arr-2" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
                  </svg>
                  <span className="text">Comparar Agora</span>
                  <span className="circle" />
                  <svg viewBox="0 0 24 24" className="arr-1" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Atalhos Rápidos de Busca por Marcas e Categorias Populares + Subcategorias Expansíveis */}
          <div className="relative mb-5 sm:mb-6 bg-[#0A0A0A] rounded-2xl p-2.5 sm:p-4 border border-zinc-800 shadow-lg space-y-2.5 sm:space-y-3">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-white shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
                <span className="text-[11px] font-black uppercase tracking-[0.12em] text-zinc-200">
                  Filtro Rápido
                </span>
              </div>

              {QUICK_FILTER_CHIPS.map((chip) => {
                const active = quickFilter === chip.id && searchQuery.trim() === '';
                const count = products.filter((p) => matchesQuickFilter(p, chip.id)).length;
                return (
                  <button
                    type="button"
                    key={chip.id}
                    onClick={() => {
                      setQuickFilter(chip.id);
                      setSubFilter('all');
                      setSelectedCategory('Todos');
                      setSearchQuery('');
                    }}
                    className={`group relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#10B981] text-[#0A0A0A] shadow-[0_6px_18px_rgba(16,185,129,0.35)] border border-[#34D399]'
                        : 'bg-white/[0.05] hover:bg-white/[0.12] text-zinc-200 border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <BrandLogo
                      brand={chip.brand}
                      size="md"
                      className="transition-transform group-hover:scale-105"
                    />
                    <span className="tracking-tight">{chip.label}</span>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                        active
                          ? 'bg-[#0A0A0A]/20 text-[#0A0A0A]'
                          : 'bg-white/10 text-zinc-400 group-hover:text-white'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subcategorias Dinâmicas do Tópico Selecionado (Apple, Xiaomi, Realme, Samsung, Gamer, JBL, etc.) */}
            {quickFilter !== 'todos' && SUB_FILTERS_BY_TOPIC[quickFilter] && (
              <div className="pt-2 sm:pt-2.5 border-t border-white/10 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
                <span className="inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-[#7C63E6]/20 border border-[#7C63E6]/40 text-[#C4B5FD] text-[10px] font-black uppercase tracking-wider shrink-0">
                  <span>↳ {QUICK_FILTER_CHIPS.find((c) => c.id === quickFilter)?.label}:</span>
                </span>

                {SUB_FILTERS_BY_TOPIC[quickFilter].map((sub) => {
                  const topicProducts = products.filter((p) => matchesQuickFilter(p, quickFilter));
                  const subCount = topicProducts.filter((p) => sub.match(p)).length;
                  const isSubActive = subFilter === sub.id;

                  return (
                    <button
                      type="button"
                      key={sub.id}
                      onClick={() => {
                        setSubFilter(sub.id);
                        setSearchQuery('');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer ${
                        isSubActive
                          ? 'bg-[#7C63E6] text-white shadow-[0_4px_14px_rgba(124,99,230,0.45)] border border-[#A78BFA]'
                          : 'bg-white/[0.04] hover:bg-white/[0.10] text-zinc-300 border border-white/10 hover:border-white/20'
                      }`}
                    >
                      <BrandLogo brand={sub.brand} size="sm" />
                      <span>{sub.label}</span>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                          isSubActive
                            ? 'bg-black/25 text-white'
                            : 'bg-white/10 text-zinc-400'
                        }`}
                      >
                        {subCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Barra Compacta de Ordenação e Visualização */}
          <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4 px-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-zinc-500">
                <strong className="text-zinc-900">{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'produto' : 'produtos'}
              </span>
              {(selectedCategory !== 'Todos' ||
                quickFilter !== 'todos' ||
                searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Todos');
                    setQuickFilter('todos');
                    setSubFilter('all');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#059669] hover:underline cursor-pointer ml-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Ver Todos</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="sm:hidden inline-flex items-center bg-white border border-zinc-200 rounded-lg p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setMobileColumns(2)}
                  className={`px-2 py-1 rounded text-[11px] font-extrabold transition-colors ${
                    mobileColumns === 2 ? 'bg-[#0A0A0A] text-[#34D399]' : 'text-zinc-500'
                  }`}
                  aria-label="2 colunas no celular"
                >
                  <Grid2x2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileColumns(1)}
                  className={`px-2 py-1 rounded text-[11px] font-extrabold transition-colors ${
                    mobileColumns === 1 ? 'bg-[#0A0A0A] text-[#34D399]' : 'text-zinc-500'
                  }`}
                  aria-label="1 coluna no celular"
                >
                  <Rows3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
                <SlidersHorizontal className="w-3 h-3 text-[#059669] shrink-0" />
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Ordenar produtos"
                  className="bg-transparent text-[11px] sm:text-xs font-extrabold text-[#0A0A0A] focus:outline-none cursor-pointer"
                >
                  <option value="destaques">Destaques</option>
                  <option value="menor-preco">Menor Preço PIX</option>
                  <option value="maior-desconto">Maior Desconto</option>
                  <option value="melhor-avaliacao">Melhor Avaliação</option>
                </select>
              </div>
            </div>
          </div>

          {/* Grid de Produtos Responsivo (1 ou 2 Colunas no Celular -> 2 no Tablet -> 3/4 no Desktop) */}
          {filteredProducts.length === 0 ? (
            <div className="bg-[#FFFFFF] rounded-2xl border border-zinc-200 p-8 sm:p-12 text-center max-w-xl mx-auto my-6 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-[#10B981]/15 text-[#059669] flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-black text-[#0A0A0A] mb-1">
                Nenhum produto encontrado para sua busca
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 mb-6">
                Não encontramos itens correspondentes a &ldquo;{searchQuery}&rdquo; em{' '}
                {selectedCategory}. Tente buscar por outro termo ou veja todos os departamentos.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setQuickFilter('todos');
                  setSubFilter('all');
                  setSearchQuery('');
                }}
                className="bg-[#10B981] hover:bg-[#059669] text-[#0A0A0A] font-black text-xs sm:text-sm px-6 py-3 rounded-xl transition-all cursor-pointer"
              >
                Limpar Filtros e Mostrar Tudo
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid ${
                  mobileColumns === 2 ? 'grid-cols-2 gap-2.5' : 'grid-cols-1 gap-4'
                } sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4`}
              >
                {visibleProducts.map((product, idx) => (
                  <MotionReveal key={product.id} delayMs={(idx % 4) * 30} offsetY={14}>
                    <ProductCard
                      product={product}
                      selectedRegion={selectedRegion}
                      onAddToCart={handleAddToCart}
                      onSelectProduct={setSelectedProduct}
                      onOpenTradeIn={handleOpenTradeIn}
                      compactMobile={mobileColumns === 2}
                      allProducts={products}
                    />
                  </MotionReveal>
                ))}
              </div>

              {/* Sentinela de rolagem infinita e botão manual de carregar mais */}
              {visibleCount < filteredProducts.length && (
                <div className="pt-8 sm:pt-10 flex flex-col items-center justify-center gap-3">
                  <div ref={loadMoreRef} className="h-4 w-full" />
                  <p className="text-xs text-zinc-500 font-medium">
                    Exibindo <strong className="text-zinc-900">{visibleProducts.length}</strong> de{' '}
                    <strong className="text-zinc-900">{filteredProducts.length}</strong> produtos
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => Math.min(prev + 32, filteredProducts.length))
                    }
                    className="inline-flex items-center gap-2 bg-[#0A0A0A] hover:bg-zinc-800 active:scale-95 text-white px-7 py-3 rounded-2xl font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    <span>Carregar Mais Produtos</span>
                    <span className="text-[#34D399] font-black">
                      (+{Math.min(32, filteredProducts.length - visibleProducts.length)})
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      </div>

      {/* Modal de Informações e SEO Completo ao Clicar em Qualquer Produto */}
      <ProductDetailModal
        product={selectedProduct}
        selectedRegion={selectedRegion}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onOpenTradeIn={handleOpenTradeIn}
        allProducts={products}
      />

      {/* 5. Seções Completas de Conversão & Footer (PC / Desktop Intacto) */}
      <div className="hidden lg:block">
        <TrustAndTestimonials
          selectedRegion={selectedRegion}
          onExploreClick={scrollToCatalog}
        />

        {/* 6. Footer Completo & Botão Flutuante de WhatsApp */}
        <FooterAndFloatingWhatsApp
          selectedRegion={selectedRegion}
          onSelectCategory={setSelectedCategory}
        />
      </div>

      {/* 7. Barra de Navegação Inferior Legada (Oculta no novo layout mobile) */}
      <div className="hidden">
        <MobileBottomBar
          cartCount={cartCount}
          cartSubtotalPix={cartSubtotalPix}
          cartSubtotalRaw={cartSubtotalRaw}
          selectedRegion={selectedRegion}
          onOpenCart={() => setIsCartOpen(true)}
          onHomeClick={() => {
            setSelectedCategory('Todos');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onCategoriesClick={scrollToDepartments}
          onSearchClick={focusMobileSearch}
        />
      </div>

      {/* 4. Carrinho Lateral (Drawer) & Fluxo de Checkout Híbrido com Cálculo de Frete por Localidade */}
      <CartAndCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        selectedRegion={selectedRegion}
        onSelectRegion={handleSelectRegion}
        regions={regions}
      />

      {/* 8. Simulador Interativo de Troca Fácil (Trade-In / Usado como Entrada) */}
      <TradeInModal
        isOpen={isTradeInOpen}
        onClose={() => setIsTradeInOpen(false)}
        preSelectedProduct={tradeInTargetProduct}
        selectedRegion={selectedRegion}
        allProducts={products}
      />

      {/* 9. Comparador Lado a Lado de Aparelhos (Vale a Pena o Upgrade?) */}
      <DeviceComparatorModal
        isOpen={isComparatorOpen}
        onClose={() => setIsComparatorOpen(false)}
        onAddToCart={handleAddToCart}
        onOpenTradeIn={handleOpenTradeIn}
        initialProductA={comparatorProductA}
        allProducts={products}
      />

      {/* 10. Prova Social em Tempo Real (Toasts de Pedidos e Entregas no DF) */}
      <LiveSocialProofToast />

      {/* Menu Flutuante Fixo Mobile (Exibe em todas as telas/modais) */}
      <MobileFloatingNav
        activeTab={
          (isMobileMenuOpen
            ? 'menu'
            : isComparatorOpen
            ? 'compare'
            : isCartOpen
            ? 'sales'
            : 'home') as MobileNavTab
        }
        cartCount={cartCount}
        onHome={() => {
          setSelectedProduct(null);
          setIsCartOpen(false);
          setIsTradeInOpen(false);
          setIsComparatorOpen(false);
          setIsMobileMenuOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSales={() => {
          setSelectedProduct(null);
          setIsTradeInOpen(false);
          setIsComparatorOpen(false);
          setIsMobileMenuOpen(false);
          setIsCartOpen(true);
        }}
        onCompare={() => {
          setSelectedProduct(null);
          setIsCartOpen(false);
          setIsTradeInOpen(false);
          setIsMobileMenuOpen(false);
          handleOpenComparator();
        }}
        onMenu={() => {
          setSelectedProduct(null);
          setIsCartOpen(false);
          setIsTradeInOpen(false);
          setIsComparatorOpen(false);
          setIsMobileMenuOpen((prev) => !prev);
        }}
      />


      {/* Toast de Feedback Visual Rápido ao Adicionar Produto */}
      {toastProduct && !isCartOpen && (
        <div className="hidden lg:flex fixed bottom-20 right-5 z-40 bg-[#121212] text-white border border-[#10B981] rounded-2xl p-4 shadow-2xl max-w-xs items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold text-white truncate">
              {toastProduct.nome}
            </p>
            <p className="text-[11px] text-[#34D399] font-bold">
              Adicionado • {formatBRL(toastProduct.precoPix)} no PIX
            </p>
          </div>
          <button
            type="button"
            onClick={() => setToastProduct(null)}
            className="text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
