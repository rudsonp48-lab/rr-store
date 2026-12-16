'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  ShoppingBag,
  Sparkles,
  SlidersHorizontal,
  RefreshCw,
  ArrowLeftRight,
  MapPin,
  ChevronRight,
  Check,
  MessageCircle,
} from 'lucide-react';
import { CategoryId, DFRegion, Product } from '../types/store';
import { formatBRL } from '../data/mockData';
import { getProductVariantConfig, getPureModelName } from '../data/productVariantUtils';
import { buildConsultantWhatsAppUrl } from '../data/whatsappUtils';
import CutoutImage from './CutoutImage';
import BrandLogo, { BrandLogoKey } from './BrandLogo';
import { resolveProductCutout } from '../data/productCutouts';

export type MobileQuickFilterId =
  | 'todos'
  | 'apple'
  | 'xiaomi'
  | 'realme'
  | 'samsung'
  | 'gamer'
  | 'jbl-audio'
  | 'smartwatches'
  | 'ssd';

export type MobileSortOption = 'destaques' | 'menor-preco' | 'maior-desconto' | 'melhor-avaliacao';

interface MobileStorefrontProps {
  products: Product[];
  filteredProducts: Product[];
  visibleProducts: Product[];
  visibleCount: number;
  onLoadMore: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  quickFilter: MobileQuickFilterId;
  onSelectQuickFilter: (id: MobileQuickFilterId) => void;
  onSelectCategory: (cat: CategoryId) => void;
  sortBy: MobileSortOption;
  onSortChange: (sort: MobileSortOption) => void;
  selectedRegion: DFRegion;
  onSelectRegion: (region: DFRegion) => void;
  regions: DFRegion[];
  cartCount: number;
  cartSubtotalPix: number;
  onOpenCart: () => void;
  onSelectProduct: (product: Product) => void;
  onOpenTradeIn: (product?: Product) => void;
  onOpenComparator: () => void;
  isMenuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  filterCounts?: Record<string, number>;
}

const MOBILE_FILTER_PILLS: { id: MobileQuickFilterId; label: string; brand: BrandLogoKey }[] = [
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

export default function MobileStorefront({
  products,
  filteredProducts,
  visibleProducts,
  visibleCount,
  onLoadMore,
  searchQuery,
  onSearchChange,
  quickFilter,
  onSelectQuickFilter,
  onSelectCategory,
  sortBy,
  onSortChange,
  selectedRegion,
  onSelectRegion,
  regions,
  cartCount,
  cartSubtotalPix,
  onOpenCart,
  onSelectProduct,
  onOpenTradeIn,
  onOpenComparator,
  isMenuOpen: controlledMenuOpen,
  onMenuOpenChange,
  filterCounts,
}: MobileStorefrontProps) {
  const [internalMenuOpen, setInternalMenuOpen] = useState(false);
  const isMenuOpen = controlledMenuOpen !== undefined ? controlledMenuOpen : internalMenuOpen;
  const setIsMenuOpen = (open: boolean) => {
    if (onMenuOpenChange) {
      onMenuOpenChange(open);
    } else {
      setInternalMenuOpen(open);
    }
  };
  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  // Produtos em destaque para o slider do banner mobile (modelos distintos em estoque)
  const bannerSlides = useMemo(() => {
    const inStock = products.filter((p) => p.estoque > 0 && p.imagem);
    const prioritizedIds = [
      'rr-apple-ip18pro-256-bordo',
      'rr-apple-ip18pm-256-bordo',
      'rr-apple-watch-s12-42-dourado-bordo',
      'rr-apple-macbook-air-m5-512-midnight',
      'rr-apple-ipadpro-m5-13-256-preto',
      'rr-apple-airpods-max2-azul',
      'rr-apple-airpods-pro-3',
      'rr-apple-ip18duo-256-silver',
    ];

    const picked: Product[] = [];
    const seenModels = new Set<string>();

    const tryPush = (p?: Product) => {
      if (!p || p.estoque <= 0 || !p.imagem) return;
      const modelKey = getPureModelName(p.nome).toLowerCase() || p.id;
      if (seenModels.has(modelKey)) return;
      seenModels.add(modelKey);
      picked.push(p);
    };

    for (const id of prioritizedIds) {
      tryPush(inStock.find((p) => p.id === id));
    }

    for (const p of inStock) {
      if (picked.length >= 7) break;
      tryPush(p);
    }

    if (picked.length === 0 && products[0]) {
      picked.push(products[0]);
    }
    return picked;
  }, [products]);

  useEffect(() => {
    if (bannerSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % bannerSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [bannerSlides.length]);

  useEffect(() => {
    if (activeSlide >= bannerSlides.length && bannerSlides.length > 0) {
      setActiveSlide(0);
    }
  }, [activeSlide, bannerSlides.length]);

  const handleBannerTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleBannerTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || bannerSlides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 35) return;
    if (delta < 0) {
      setActiveSlide((prev) => (prev + 1) % bannerSlides.length);
    } else {
      setActiveSlide((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length);
    }
  };

  const activeTitle = useMemo(() => {
    if (searchQuery.trim()) return 'Resultados';
    const found = MOBILE_FILTER_PILLS.find((p) => p.id === quickFilter);
    return quickFilter === 'todos' ? 'Novidades' : found?.label || 'Novidades';
  }, [quickFilter, searchQuery]);

  return (
    <div className="lg:hidden min-h-screen bg-[#FAF8FE] text-[#1B1130] flex flex-col">
      {/* 1. Topo Lavanda Suave com Busca e Avatar/Menu */}
      <header className="bg-gradient-to-b from-[#D7C9F6] via-[#E8DFFA] to-[#FAF8FE] pt-3.5 pb-7 px-4">
        <div className="max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-2">
          {/* Barra de Busca em Pílula Branca com Borda Refinada */}
          <div className="flex-1 min-w-0 bg-white rounded-full px-3.5 py-2.5 shadow-[0_2px_12px_rgba(45,27,78,0.05)] flex items-center gap-2 border border-[#E4DCF7] focus-within:border-[#7C4DFF] focus-within:ring-2 focus-within:ring-[#7C4DFF]/15 transition-all">
            <Search className="w-4 h-4 text-[#2D1B4E] shrink-0" />
            <input
              id="rr-mobile-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar iPhone, Mac, Watch..."
              className="w-full bg-transparent text-[12.5px] font-medium text-[#1B1130] placeholder:text-[#8E7DB3] focus:outline-none truncate"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpar busca"
                className="text-[#8E7DB3] hover:text-[#2D1B4E] p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Botão Compacto de Sacola */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Abrir sacola"
            className="relative w-10 h-10 rounded-full bg-white text-[#2D1B4E] flex items-center justify-center shadow-[0_2px_12px_rgba(45,27,78,0.05)] shrink-0 border border-[#E4DCF7] active:scale-95 transition-transform"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5E35B1] text-white text-[10px] font-black flex items-center justify-center border-2 border-white shadow-xs">
                {cartCount}
              </span>
            )}
          </button>

          {/* Logo Circular RR Mobile com Aro de Destaque */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Abrir opções da loja"
            className="relative w-10 h-10 rounded-full bg-[#0D0D12] overflow-hidden flex items-center justify-center shrink-0 border-2 border-white ring-2 ring-[#7C4DFF]/35 shadow-[0_3px_12px_rgba(45,27,78,0.12)] active:scale-95 transition-transform"
          >
            <img
              src="/rr-mobile-logo.jpg"
              alt="RR Mobile"
              className="w-full h-full object-cover scale-110"
            />
          </button>
        </div>

        {/* Banner Slider Roxo Vibrante com Acabamento Premium de Estúdio */}
        {!searchQuery.trim() && bannerSlides.length > 0 && (
          <div
            onTouchStart={handleBannerTouchStart}
            onTouchEnd={handleBannerTouchEnd}
            className="mt-3.5 rounded-[30px] bg-gradient-to-br from-[#270E4F] via-[#481E8C] to-[#6329B8] h-[238px] text-white relative overflow-hidden shadow-[0_18px_40px_rgba(45,17,82,0.32),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-white/20"
          >
            {/* Brilhos atmosféricos e reflexo superior de vidro */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none z-10" />
            <div className="absolute -right-8 -top-8 w-52 h-52 rounded-full bg-[#A855F7]/35 blur-3xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-8 w-44 h-44 rounded-full bg-[#7C3AED]/30 blur-2xl pointer-events-none" />

            {/* Trilha do Slider */}
            <div
              className="flex h-full transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {bannerSlides.map((slide) => {
                const slideModel = getPureModelName(slide.nome) || slide.nome;
                const slideCutout = resolveProductCutout(slide);
                return (
                  <div
                    key={slide.id}
                    onClick={() => onSelectProduct(slide)}
                    className="w-full h-full shrink-0 pl-4 pr-1.5 py-2 flex items-center justify-between gap-1 cursor-pointer relative z-10"
                  >
                    <div className="flex-1 min-w-0 flex flex-col justify-between h-full pt-2.5 pb-4.5">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-[10.5px] font-extrabold tracking-wide border border-white/25 shadow-xs">
                          <Sparkles className="w-3 h-3 text-[#E9D5FF] fill-[#E9D5FF]/60" />
                          Novidades
                        </span>

                        <h2 className="text-[21px] font-black leading-[1.12] tracking-tight mt-2 text-white line-clamp-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]">
                          {slideModel}
                        </h2>

                        <div className="mt-2 flex flex-col">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[17px] font-black text-white tracking-tight drop-shadow-xs">
                              {formatBRL(slide.precoPix)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/25 border border-[#10B981]/40 text-[#34D399] text-[9.5px] font-black uppercase tracking-wider">
                              no PIX
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-purple-200/80 mt-0.5">
                            ou 12x no cartão de crédito
                          </span>
                        </div>
                      </div>

                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#2B1055] bg-white hover:bg-purple-50 px-3.5 py-1.5 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.18)] active:scale-95 transition-all">
                          <span>Ver detalhes</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#5E35B1]" />
                        </span>
                      </div>
                    </div>

                    {/* Foto Grande de Estúdio com Sombra Realista no Piso */}
                    <div className="w-[50%] h-full shrink-0 relative flex items-center justify-center p-2">
                      <div className="absolute bottom-2.5 w-32 h-3.5 bg-black/45 rounded-full blur-md pointer-events-none" />
                      <CutoutImage
                        src={slideCutout}
                        alt={slide.nome}
                        className="w-full h-full object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.45)] relative z-10 transition-transform duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Indicadores (Dots) do Slider Estilo Apple */}
            {bannerSlides.length > 1 && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                {bannerSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Ir para slide ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlide(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeSlide
                        ? 'w-6 bg-white shadow-[0_0_8px_rgba(255,255,255,0.7)]'
                        : 'w-1.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </header>

      {/* 2. Sheet Principal Arredondada ("Novidades" + Pílulas + Grid) */}
      <main className="flex-1 bg-[#FAF8FE] rounded-t-[32px] -mt-3 pt-4 px-4 pb-28">
        <div className="max-w-2xl mx-auto w-full">
        {/* Cabeçalho da Seção + Ícone 3 Linhas de Menu/Ordenação */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-[24px] font-black text-[#1B1130] tracking-tight leading-none">
              {activeTitle}
            </h1>
            <p className="text-[11px] font-semibold text-[#7A6A9E] mt-1">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'modelo' : 'modelos'} • Entrega {selectedRegion.nome}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Ordenar e filtrar"
            className="w-9 h-9 rounded-full bg-white border border-[#E7DFF8] flex items-center justify-center text-[#2D1B4E] shadow-2xs active:scale-95 transition-transform"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Pílulas de Filtro Horizontal com Logos e Contagem (Igual Referência 2) */}
        <div
          id="mobile-filter-pills"
          className="bg-[#0A0A0A] rounded-2xl p-2 border border-zinc-800 shadow-md mb-3.5"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {MOBILE_FILTER_PILLS.map((pill) => {
              const active = quickFilter === pill.id && searchQuery.trim() === '';
              const count = filterCounts?.[pill.id] ?? (pill.id === 'todos' ? products.length : 0);
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    onSelectQuickFilter(pill.id);
                    onSelectCategory('Todos');
                    onSearchChange('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#5E35B1] text-white shadow-[0_6px_18px_rgba(94,53,177,0.4)] border border-[#8B68D6]'
                      : 'bg-white/[0.06] text-zinc-200 border border-white/10'
                  }`}
                >
                  <BrandLogo brand={pill.brand} size="md" />
                  <span className="tracking-tight">{pill.label}</span>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white/10 text-zinc-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid 2 Colunas Estilo Apple/Lavanda do Mockup */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E7DFF8] p-8 text-center my-6 shadow-xs">
            <p className="text-sm font-black text-[#1B1130] mb-1">
              Nenhum produto encontrado
            </p>
            <p className="text-xs text-[#7A6A9E] mb-4">
              Tente outro termo ou limpe os filtros.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectQuickFilter('todos');
                onSelectCategory('Todos');
                onSearchChange('');
              }}
              className="bg-[#2D1B4E] text-white text-xs font-bold px-5 py-2.5 rounded-full"
            >
              Mostrar Todos
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {visibleProducts.map((product) => {
                const variantConfig = getProductVariantConfig(product, products);
                const pureName = getPureModelName(product.nome);
                const isOutOfStock = product.estoque <= 0;

                return (
                  <div
                    key={product.id}
                    onClick={() => onSelectProduct(product)}
                    className={`rounded-[24px] p-3 flex flex-col justify-between relative active:scale-[0.97] transition-transform cursor-pointer border ${
                      isOutOfStock
                        ? 'bg-[#F5F1FC]/90 border-red-200/80'
                        : 'bg-[#EFEAFB] border-[#E5DDF8]/70'
                    }`}
                  >
                    {/* Badge vermelho caso em falta */}
                    {isOutOfStock && (
                      <span className="self-start px-2 py-0.5 rounded-full bg-red-600 text-[9px] font-black uppercase tracking-wider text-white mb-1 shadow-xs">
                        Em falta
                      </span>
                    )}

                    {/* Foto Flutuante Centralizada Ampliada */}
                    <div className="w-full h-36 flex items-center justify-center my-0.5 relative">
                      <CutoutImage
                        src={resolveProductCutout(product)}
                        alt={product.nome}
                        className={`w-full h-full object-contain scale-105 drop-shadow-[0_6px_12px_rgba(45,27,78,0.12)] ${
                          isOutOfStock ? 'opacity-50 grayscale-[45%]' : ''
                        }`}
                      />
                    </div>

                    {/* Nome e Preço Limpos (riscado caso Em falta) */}
                    <div className="mt-1.5">
                      <h3
                        className={`text-[13px] font-bold leading-tight line-clamp-2 ${
                          isOutOfStock
                            ? 'line-through decoration-red-500/80 decoration-2 text-[#7A6A9E]'
                            : 'text-[#1B1130]'
                        }`}
                      >
                        {pureName || product.nome}
                      </h3>

                      <div className="flex items-center justify-between gap-1 mt-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`text-[12px] font-bold truncate ${
                              isOutOfStock
                                ? 'line-through decoration-red-500/70 text-[#9A8BB8]'
                                : 'text-[#5E4B8B]'
                            }`}
                          >
                            {formatBRL(product.precoPix)}
                          </span>
                          {isOutOfStock && (
                            <span className="text-[9px] font-black uppercase text-red-600 shrink-0">
                              Em falta
                            </span>
                          )}
                        </div>

                        {/* Bolinhas de cores discretas */}
                        {variantConfig.hasColorOptions && (
                          <div className="flex items-center -space-x-0.5">
                            {variantConfig.availableColors.slice(0, 4).map((c) => (
                              <span
                                key={c.id}
                                className={`w-2.5 h-2.5 rounded-full border border-white relative overflow-hidden ${
                                  c.inStock === false ? 'opacity-40' : ''
                                }`}
                                style={{ backgroundColor: c.hex }}
                              >
                                {c.inStock === false && (
                                  <span className="absolute inset-0 flex items-center justify-center">
                                    <span className="w-[140%] h-[1px] bg-red-500 -rotate-45" />
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {visibleCount < filteredProducts.length && (
              <div className="pt-6 flex justify-center">
                <button
                  type="button"
                  onClick={onLoadMore}
                  className="bg-white border border-[#DFD5F8] text-[#2D1B4E] font-bold text-xs px-6 py-2.5 rounded-full shadow-xs active:scale-95 transition-transform"
                >
                  Carregar mais ({Math.min(32, filteredProducts.length - visibleCount)})
                </button>
              </div>
            )}
          </>
        )}
        </div>
      </main>

      {/* 3. Gaveta de Opções / Ordenação / Troca / Comparador / Região */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
          onClick={() => setIsMenuOpen(false)}
        >
          <div
            className="w-full bg-[#FAF8FE] rounded-t-[32px] p-5 pb-8 space-y-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#1B1130]">Opções RR-MOBILE</h2>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-[#E7DFF8] flex items-center justify-center text-[#2D1B4E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Ordenação */}
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-[#7A6A9E]">
                Ordenar por
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'destaques', label: 'Destaques' },
                  { id: 'menor-preco', label: 'Menor Preço PIX' },
                  { id: 'maior-desconto', label: 'Maior Desconto' },
                  { id: 'melhor-avaliacao', label: 'Melhor Avaliação' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSortChange(opt.id as MobileSortOption);
                      setIsMenuOpen(false);
                    }}
                    className={`px-3 py-2.5 rounded-2xl text-xs font-bold border text-left flex items-center justify-between ${
                      sortBy === opt.id
                        ? 'bg-[#2D1B4E] text-white border-[#2D1B4E]'
                        : 'bg-white text-[#1B1130] border-[#E7DFF8]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Ferramentas (Trade-In, Comparador, WhatsApp) */}
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-[#7A6A9E]">
                Ferramentas
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenTradeIn();
                  }}
                  className="w-full bg-white border border-[#E7DFF8] rounded-2xl p-3.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#EFEAFB] text-[#2D1B4E] flex items-center justify-center">
                      <RefreshCw className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#1B1130]">Dar Usado na Troca</p>
                      <p className="text-[11px] text-[#7A6A9E]">Avalie seu aparelho na hora</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#7A6A9E]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenComparator();
                  }}
                  className="w-full bg-white border border-[#E7DFF8] rounded-2xl p-3.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#EFEAFB] text-[#2D1B4E] flex items-center justify-center">
                      <ArrowLeftRight className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#1B1130]">Comparar Modelos</p>
                      <p className="text-[11px] text-[#7A6A9E]">Compare fichas técnicas lado a lado</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#7A6A9E]" />
                </button>

                <a
                  href={buildConsultantWhatsAppUrl(selectedRegion.nome)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#2D1B4E] text-white rounded-2xl p-3.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-5 h-5 text-[#D8CEFA]" />
                    <div>
                      <p className="text-xs font-black">Falar com Consultor RR-MOBILE</p>
                      <p className="text-[11px] text-[#D8CEFA]">Atendimento rápido no WhatsApp</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Região de Entrega */}
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-[#7A6A9E] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Região de Entrega no DF
              </p>
              <select
                value={selectedRegion.id}
                onChange={(e) => {
                  const reg = regions.find((r) => r.id === e.target.value);
                  if (reg) onSelectRegion(reg);
                }}
                className="w-full bg-white border border-[#E7DFF8] rounded-2xl px-4 py-3 text-xs font-bold text-[#1B1130] focus:outline-none"
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nome} ({r.tempoEstimado})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
