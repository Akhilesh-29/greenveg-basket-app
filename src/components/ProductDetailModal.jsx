import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import config from '../config';
import { isNonFoodCategory, resolveProductNutrition } from '../utils/nutrition';

function getCategoryDefaults(category = '') {
  const lower = String(category).toLowerCase();
  if (lower.includes('leafy') || lower.includes('herb')) {
    return {
      shelfLife: '2–3 days',
      storageTip: 'Keep in a breathable bag in refrigerator crisper',
    };
  }
  if (lower.includes('fruit')) {
    return {
      shelfLife: '4–7 days',
      storageTip: 'Store in a cool, dry place or refrigerate after ripening',
    };
  }
  if (lower.includes('dairy')) {
    return {
      shelfLife: '2–5 days (see pack)',
      storageTip: 'Keep refrigerated at 2–4°C at all times',
    };
  }
  if (lower.includes('home') || lower.includes('essential') || lower.includes('clean')) {
    return {
      shelfLife: '24 months (see pack)',
      storageTip: 'Store in a cool, dry place away from sunlight',
    };
  }
  return {
    shelfLife: '3–5 days',
    storageTip: 'Store in a cool, dry place or refrigerator crisper',
  };
}

function ExtraSectionBlock({ section, open, onToggle }) {
  if (!section || !section.title) return null;

  return (
    <div className="mt-2 border-y border-gray-100 bg-white px-4 py-3.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="font-heading text-sm font-extrabold text-[#143D22]">
          {section.title}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-2.5 space-y-2 text-xs text-gray-600">
          {section.body && <p className="leading-relaxed">{section.body}</p>}

          {Array.isArray(section.bullets) && section.bullets.length > 0 && (
            <ul className="space-y-1.5 pl-1">
              {section.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B7F3B]" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {Array.isArray(section.rows) && section.rows.length > 0 && (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#F8FAF8]">
              {section.rows.map((row, idx) => (
                <div key={idx} className="flex justify-between gap-3 px-3 py-2">
                  <span className="text-gray-500">{row.label}</span>
                  <span className="text-right font-semibold text-[#143D22]">{row.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProductDetailModal({
  product,
  allProducts = [],
  basket = [],
  wishlistIds = [],
  pdpSettings = null,
  onAdd,
  onUpdateQty,
  onToggleWishlist,
  onSelectProduct,
  onClose,
}) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [prevProductId, setPrevProductId] = useState(product?.id);
  const carouselRef = useRef(null);
  const [toast, setToast] = useState('');
  const [openSections, setOpenSections] = useState({
    details: true,
    nutrition: true,
    seller: true,
  });

  if (product?.id !== prevProductId) {
    setPrevProductId(product?.id);
    setSelectedVariantIdx(0);
    setSlideIdx(0);
  }

  const mergedConfig = useMemo(() => {
    const defaults = config.pdpDefaults || {};
    return {
      ...defaults,
      ...(pdpSettings || {}),
      trustBadges:
        Array.isArray(pdpSettings?.trustBadges) && pdpSettings.trustBadges.length > 0
          ? pdpSettings.trustBadges
          : defaults.trustBadges || [],
      nonFoodCategories:
        Array.isArray(pdpSettings?.nonFoodCategories) && pdpSettings.nonFoodCategories.length > 0
          ? pdpSettings.nonFoodCategories
          : defaults.nonFoodCategories || [],
      extraSections: Array.isArray(pdpSettings?.extraSections)
        ? pdpSettings.extraSections
        : defaults.extraSections || [],
    };
  }, [pdpSettings]);

  const variants = useMemo(() => {
    if (Array.isArray(product?.variants) && product.variants.length > 0) {
      return product.variants;
    }
    return null;
  }, [product]);

  const activeVariant = variants ? variants[selectedVariantIdx] || variants[0] : null;
  const activeUnit = activeVariant?.unit || product?.unit;
  const activePrice = activeVariant?.price ? Number(activeVariant.price) : product?.price;
  const activeMrp = activeVariant?.mrp ? Number(activeVariant.mrp) : product?.mrp;
  const activeProductId =
    activeVariant && activeVariant.unit !== product?.unit
      ? `${product.id}__${activeVariant.unit}`
      : product?.id;

  const activeProductForBasket = useMemo(
    () =>
      product
        ? {
            ...product,
            id: activeProductId,
            sku: activeVariant?.sku || product.sku || null,
            unit: activeUnit,
            price: activePrice,
            name:
              activeVariant && activeVariant.unit !== product.unit
                ? `${product.name} (${activeUnit})`
                : product.name,
          }
        : null,
    [product, activeProductId, activeUnit, activePrice, activeVariant]
  );

  const basketItem = basket.find((i) => i.id === activeProductId);
  const qty = basketItem?.quantity || 0;
  const isWishlisted = wishlistIds.includes(product?.id);

  const nutrition = useMemo(
    () => resolveProductNutrition(product, mergedConfig),
    [product, mergedConfig]
  );

  const similarProducts = useMemo(() => {
    if (!product) return [];
    const sameCat = allProducts.filter(
      (p) => p.id !== product.id && p.inStock && p.category === product.category
    );
    const otherCat = allProducts.filter(
      (p) => p.id !== product.id && p.inStock && p.category !== product.category
    );
    return [...sameCat, ...otherCat].slice(0, 8);
  }, [allProducts, product]);

  if (!product) return null;

  const gallery =
    Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery
      : [product.image];
  const discountPct =
    activeMrp && activeMrp > activePrice
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : 0;

  const catDefaults = getCategoryDefaults(product.category);
  const nonFood = isNonFoodCategory(product.category, mergedConfig.nonFoodCategories);
  const originText = product.countryOfOrigin || mergedConfig.defaultOrigin || 'India';
  const importedText = product.isImported
    ? `Yes (${originText})`
    : originText.toLowerCase() === 'india'
    ? 'No (Locally Sourced)'
    : 'No';

  const sellerName =
    product.sellerOverride?.sellerName || mergedConfig.sellerName;
  const sellerAddress =
    product.sellerOverride?.sellerAddress || mergedConfig.sellerAddress;
  const fssaiLicense =
    product.sellerOverride?.fssaiLicense || mergedConfig.fssaiLicense;

  const returnPolicyBanner =
    product.returnPolicy ||
    (nonFood
      ? 'Damaged or defective items can be replaced within 24 hours of delivery from Your Orders.'
      : mergedConfig.returnPolicy);

  const allExtraSections = [
    ...(mergedConfig.extraSections || []),
    ...(Array.isArray(product.extraSections) ? product.extraSections : []),
  ];

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(window._pdpToastTimer);
    window._pdpToastTimer = window.setTimeout(() => setToast(''), 2000);
  };

  const handleShare = async () => {
    const shareText = `${product.name} (${activeUnit}) — ${config.currencySymbol}${activePrice} on ${config.businessName}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, text: shareText });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      showToast('Product details copied!');
    } catch {
      // User cancelled share sheet
    }
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getQty = (id) => basket.find((i) => i.id === id)?.quantity || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F8FAF8]"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto pb-28">
        {/* Flagship Hero Image Stage */}
        <div className="relative bg-gradient-to-b from-[#EFF5F0] to-[#F7F9F7] px-4 pt-3 pb-7">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white/95 text-[#143D22] shadow-sm active:scale-90"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleWishlist(product.id);
                    showToast(isWishlisted ? 'Removed from Wishlist' : 'Saved to Wishlist');
                  }}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white/95 shadow-sm active:scale-90"
                >
                  <Heart
                    className={`h-4.5 w-4.5 ${
                      isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-500'
                    }`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white/95 text-gray-700 shadow-sm active:scale-90"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
            <div
              ref={carouselRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (!el.clientWidth) return;
                const idx = Math.round(el.scrollLeft / el.clientWidth);
                if (idx !== slideIdx && idx >= 0 && idx < gallery.length) {
                  setSlideIdx(idx);
                }
              }}
              className="flex h-full w-full snap-x snap-mandatory overflow-x-auto no-scrollbar"
            >
              {(gallery.length > 0 ? gallery : [product.image]).map((imgSrc, idx) => (
                <div
                  key={`${imgSrc}-${idx}`}
                  className="flex h-full w-full shrink-0 snap-center items-center justify-center p-3"
                >
                  <img
                    src={imgSrc}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
            {product.badge && product.inStock && (
              <span className="absolute top-3 left-3 rounded-lg bg-[#1B7F3B] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase shadow-xs">
                {product.badge}
              </span>
            )}
            {product.isImported && (
              <span className="absolute top-3 right-3 rounded-lg bg-indigo-600 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase shadow-xs">
                IMPORTED
              </span>
            )}
            {gallery.length > 1 && (
              <span className="absolute right-3 bottom-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                {slideIdx + 1} / {gallery.length}
              </span>
            )}
            {!product.inStock && (
              <span className="absolute inset-x-4 bottom-3 inline-flex items-center justify-center gap-1 rounded-lg bg-gray-900/85 px-2 py-1 text-xs font-bold text-white uppercase">
                <AlertCircle className="h-3.5 w-3.5" />
                Out of Stock
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-2">
              {gallery.map((thumbSrc, idx) => (
                <button
                  key={`${thumbSrc}-thumb-${idx}`}
                  type="button"
                  onClick={() => {
                    setSlideIdx(idx);
                    if (carouselRef.current) {
                      carouselRef.current.scrollTo({
                        left: idx * carouselRef.current.clientWidth,
                        behavior: 'smooth',
                      });
                    }
                  }}
                  aria-label={`View image ${idx + 1}`}
                  className={`h-12 w-12 overflow-hidden rounded-xl border bg-white p-1 transition-all ${
                    idx === slideIdx
                      ? 'border-[#1B7F3B] ring-2 ring-[#1B7F3B]/35 scale-105'
                      : 'border-gray-200 opacity-75'
                  }`}
                >
                  <img src={thumbSrc} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Info Card */}
        <div className="relative -mt-4 rounded-t-3xl border-b border-gray-100 bg-white px-4 pt-4 pb-4 shadow-[0_-4px_16px_rgba(0,0,0,0.03)]">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="rounded-md bg-[#E8F5EC] px-2 py-0.5 text-[11px] font-semibold text-[#1B7F3B]">
              {product.category}
              {product.subcategory ? ` › ${product.subcategory}` : ''}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/90 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              <Zap className="h-3 w-3" />
              Fresh Same-Day
            </span>
          </div>

          <h1 className="font-heading text-xl leading-tight font-extrabold text-[#143D22]">
            {product.name}
          </h1>
          {product.subtitle && (
            <p className="mt-0.5 text-xs text-gray-500">{product.subtitle}</p>
          )}

          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-heading text-2xl font-extrabold text-[#143D22]">
              {config.currencySymbol}
              {activePrice}
            </span>
            {activeMrp && activeMrp > activePrice && (
              <span className="text-sm font-medium text-gray-400 line-through">
                {config.currencySymbol}
                {activeMrp}
              </span>
            )}
            {discountPct > 0 && (
              <span className="rounded-md bg-[#E8F5EC] px-1.5 py-0.5 text-[11px] font-extrabold text-[#1B7F3B]">
                {discountPct}% OFF
              </span>
            )}
            <span className="ml-auto rounded-md bg-[#F4F6F4] px-2 py-0.5 text-xs font-semibold text-gray-600">
              {activeUnit}
            </span>
          </div>

          {variants && (
            <div className="mt-4">
              <span className="mb-2 block text-xs font-bold text-[#143D22]">
                Select Pack Size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {variants.map((v, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={`${v.unit}-${idx}`}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`relative rounded-xl border p-2 text-left transition active:scale-95 ${
                        active
                          ? 'border-[#1B7F3B] bg-[#E8F5EC]/70 ring-1 ring-[#1B7F3B]'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      {v.tag && (
                        <span className="absolute -top-2 right-1.5 rounded bg-[#1B7F3B] px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {v.tag}
                        </span>
                      )}
                      <div className="font-heading text-xs font-extrabold text-[#143D22]">
                        {v.unit}
                      </div>
                      {v.sub && <div className="text-[10px] text-gray-500">{v.sub}</div>}
                      <div className="mt-1 flex items-baseline gap-1">
                        <span className="text-xs font-extrabold text-[#143D22]">
                          {config.currencySymbol}
                          {v.price}
                        </span>
                        {v.mrp && v.mrp > v.price && (
                          <span className="text-[10px] text-gray-400 line-through">
                            {config.currencySymbol}
                            {v.mrp}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Trust & Replacement Strip */}
        {mergedConfig.trustBadges.length > 0 && (
          <div className="mt-2 grid grid-cols-3 gap-2 border-y border-gray-100 bg-white px-4 py-3">
            {mergedConfig.trustBadges.slice(0, 3).map((tb, idx) => {
              const isReplacement = String(tb.label).toLowerCase().includes('replace');
              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center rounded-xl p-2 text-center ${
                    isReplacement
                      ? 'border border-amber-200/70 bg-amber-50'
                      : 'bg-[#F6F8F6]'
                  }`}
                >
                  <span className="text-base">{tb.icon}</span>
                  <span
                    className={`mt-1 text-[10px] leading-tight font-bold ${
                      isReplacement ? 'text-amber-900' : 'text-[#143D22]'
                    }`}
                  >
                    {tb.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Non-Returnable / Damage Replacement Policy Banner */}
        {returnPolicyBanner && (
          <div className="mt-2 border-y border-gray-100 bg-white px-4 py-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/60 bg-amber-50/80 p-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
              <p className="text-[11px] leading-snug text-amber-950">
                <span className="font-extrabold">
                  {nonFood ? 'Replacement Policy: ' : 'Non-Returnable · Damage Replacement: '}
                </span>
                {returnPolicyBanner}
              </p>
            </div>
          </div>
        )}

        {/* Product Details & Origin */}
        <div className="mt-2 border-y border-gray-100 bg-white px-4 py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('details')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="font-heading text-sm font-extrabold text-[#143D22]">
              Product Details &amp; Origin
            </span>
            <ChevronDown
              className={`h-4 w-4 text-gray-500 transition-transform ${
                openSections.details ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.details && (
            <div className="mt-3 space-y-2.5 text-xs">
              {product.description && (
                <p className="leading-relaxed text-gray-600">{product.description}</p>
              )}
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#F8FAF8]">
                <div className="flex justify-between px-3 py-2">
                  <span className="text-gray-500">Country of Origin</span>
                  <span className="font-bold text-[#143D22]">{originText}</span>
                </div>
                <div className="flex justify-between px-3 py-2">
                  <span className="text-gray-500">Imported</span>
                  <span className="font-bold text-[#143D22]">{importedText}</span>
                </div>
                <div className="flex justify-between px-3 py-2">
                  <span className="text-gray-500">Shelf Life</span>
                  <span className="font-semibold text-[#143D22]">
                    {product.shelfLife || catDefaults.shelfLife}
                  </span>
                </div>
                <div className="flex justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-gray-500">Storage Tip</span>
                  <span className="text-right font-semibold text-[#143D22]">
                    {product.storageTip || catDefaults.storageTip}
                  </span>
                </div>
                <div className="flex justify-between gap-3 px-3 py-2">
                  <span className="shrink-0 text-gray-500">Return Policy</span>
                  <span className="text-right font-semibold text-amber-800">
                    {mergedConfig.returnPolicyShort}
                  </span>
                </div>
                {product.sku && (
                  <div className="flex justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-gray-500">Item Code</span>
                    <span className="font-mono font-semibold text-gray-600">{product.sku}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Extra Sections (afterDetails) */}
        {allExtraSections
          .filter((s) => !s.placement || s.placement === 'afterDetails')
          .map((sec, idx) => {
            const key = `extra_det_${idx}`;
            const isOpen =
              openSections[key] !== undefined ? openSections[key] : sec.defaultOpen !== false;
            return (
              <ExtraSectionBlock
                key={key}
                section={sec}
                open={isOpen}
                onToggle={() =>
                  setOpenSections((prev) => ({ ...prev, [key]: !isOpen }))
                }
              />
            );
          })}

        {/* Nutrition Facts (above Seller Info; auto-hidden for non-eatery categories) */}
        {nutrition && (
          <div className="mt-2 border-y border-gray-100 bg-white px-4 py-3.5">
            <button
              type="button"
              onClick={() => toggleSection('nutrition')}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <span className="font-heading text-sm font-extrabold text-[#143D22]">
                  Nutrition Facts
                </span>
                <span className="ml-1.5 text-[10px] font-semibold text-gray-400">
                  per 100 gm
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-gray-500 transition-transform ${
                  openSections.nutrition ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openSections.nutrition && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                  <div className="flex items-center justify-between bg-[#143D22] px-3 py-1.5 text-[11px] font-bold text-white">
                    <span>Nutritional Information</span>
                    <span>Per 100 gm</span>
                  </div>
                  <div className="divide-y divide-gray-100">
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-bold text-[#143D22]">Energy</span>
                      <span className="font-extrabold text-[#143D22]">{nutrition.energy}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-bold text-[#143D22]">Carbohydrates</span>
                      <span className="font-extrabold text-[#143D22]">{nutrition.carbs}</span>
                    </div>
                    {nutrition.sugars && (
                      <div className="flex justify-between bg-[#F8FAF8]/70 py-1.5 pr-3 pl-6 text-gray-500">
                        <span>Natural Sugars</span>
                        <span className="font-semibold text-[#143D22]">{nutrition.sugars}</span>
                      </div>
                    )}
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-gray-600">Dietary Fiber</span>
                      <span className="font-semibold text-[#143D22]">{nutrition.fiber}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-gray-600">Protein</span>
                      <span className="font-semibold text-[#143D22]">{nutrition.protein}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-gray-600">Total Fat</span>
                      <span className="font-semibold text-[#143D22]">{nutrition.fat}</span>
                    </div>
                  </div>
                </div>

                {Array.isArray(nutrition.highlights) && nutrition.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {nutrition.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[10px] font-bold text-[#1B7F3B]"
                      >
                        ✓ {h}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-[10px] text-gray-400">
                  Approximate values per 100 gm edible portion; natural produce may vary slightly.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Seller & FSSAI Information */}
        <div className="mt-2 border-y border-gray-100 bg-white px-4 py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('seller')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="font-heading text-sm font-extrabold text-[#143D22]">
              Seller &amp; FSSAI Information
            </span>
            <ChevronDown
              className={`h-4 w-4 text-gray-500 transition-transform ${
                openSections.seller ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.seller && (
            <div className="mt-2.5 divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#F8FAF8] text-xs">
              <div className="flex justify-between gap-3 px-3 py-2">
                <span className="shrink-0 text-gray-500">Seller Name</span>
                <span className="text-right font-semibold text-[#143D22]">{sellerName}</span>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <span className="shrink-0 text-gray-500">Seller Address</span>
                <span className="text-right font-medium text-[#143D22]">{sellerAddress}</span>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <span className="shrink-0 text-gray-500">FSSAI License No.</span>
                <span className="text-right font-mono font-bold text-[#1B7F3B]">
                  {fssaiLicense}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Extra Sections (bottom) */}
        {allExtraSections
          .filter((s) => s.placement === 'bottom')
          .map((sec, idx) => {
            const key = `extra_bot_${idx}`;
            const isOpen =
              openSections[key] !== undefined ? openSections[key] : sec.defaultOpen !== false;
            return (
              <ExtraSectionBlock
                key={key}
                section={sec}
                open={isOpen}
                onToggle={() =>
                  setOpenSections((prev) => ({ ...prev, [key]: !isOpen }))
                }
              />
            );
          })}

        {/* Often Bought Together Shelf */}
        {similarProducts.length > 0 && (
          <div className="mt-2 border-t border-gray-100 bg-white px-4 py-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-heading text-sm font-extrabold text-[#143D22]">
                Often Bought Together
              </h2>
              <span className="text-[11px] font-semibold text-[#1B7F3B]">Quick Add</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {similarProducts.map((item) => {
                const simQty = getQty(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex w-32 shrink-0 flex-col justify-between rounded-2xl border border-gray-100 bg-[#F8FAF8] p-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct && onSelectProduct(item)}
                      className="text-left"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-20 w-full rounded-xl bg-[#F5F7F5] object-contain p-1.5 mix-blend-multiply"
                      />
                      <div className="mt-1.5 line-clamp-1 font-heading text-xs font-bold text-[#143D22]">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-gray-500">{item.unit}</div>
                    </button>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-heading text-xs font-extrabold text-[#143D22]">
                        {config.currencySymbol}
                        {item.price}
                      </span>
                      {simQty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAdd(item)}
                          className="rounded-lg border border-[#1B7F3B] bg-[#E8F5EC] px-2.5 py-1 text-[10px] font-extrabold text-[#1B7F3B] active:scale-95"
                        >
                          ADD
                        </button>
                      ) : (
                        <div className="flex items-center rounded-lg bg-[#1B7F3B] text-[10px] font-bold text-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, simQty - 1)}
                            className="px-1.5 py-1"
                          >
                            −
                          </button>
                          <span className="px-1">{simQty}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, simQty + 1)}
                            className="px-1.5 py-1"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#143D22] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div>
          <div className="text-[11px] font-semibold text-gray-500">{activeUnit}</div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-lg font-extrabold text-[#143D22]">
              {config.currencySymbol}
              {activePrice}
            </span>
            {activeMrp && activeMrp > activePrice && (
              <span className="text-xs text-gray-400 line-through">
                {config.currencySymbol}
                {activeMrp}
              </span>
            )}
          </div>
        </div>

        <div className="max-w-[200px] flex-1">
          {!product.inStock ? (
            <div className="w-full rounded-2xl bg-gray-100 py-3 text-center text-sm font-bold text-gray-400">
              Out of Stock
            </div>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => {
                onAdd(activeProductForBasket);
                showToast('Added to basket');
              }}
              className="w-full rounded-2xl bg-[#1B7F3B] py-3 font-heading text-sm font-extrabold text-white shadow-md transition active:scale-95"
            >
              Add to Basket
            </button>
          ) : (
            <div className="flex w-full items-center justify-between rounded-2xl bg-[#1B7F3B] px-3 py-2 text-white shadow-md">
              <button
                type="button"
                onClick={() => onUpdateQty(activeProductId, qty - 1)}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-heading text-sm font-extrabold">
                {qty} in basket
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(activeProductId, qty + 1)}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 active:scale-90"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
