import config from '../config';

const DEFAULT_FALLBACK_IMAGE = '/images/products/tomato.svg';

/**
 * Executes a read-only GROQ query against Sanity's public CDN API.
 */
async function fetchSanityQuery(groqQuery) {
  const { projectId, dataset, apiVersion } = config.sanity || {};
  if (!projectId) return null;

  const encodedQuery = encodeURIComponent(groqQuery);
  const url = `https://${projectId}.apicdn.sanity.io/v${apiVersion || '2024-01-01'}/data/query/${dataset || 'production'}?query=${encodedQuery}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Sanity query failed: ${response.status}`);
  }
  const data = await response.json();
  return data.result ?? null;
}

/**
 * Fetches live products from Sanity CMS.
 * Supports both Category references and legacy string categories.
 * Returns null if Sanity has no published products yet (so local JSON fallback is used).
 */
export async function fetchSanityProducts() {
  const query = `*[_type == "product"] | order(name asc) {
    "id": _id,
    name,
    sku,
    "category": coalesce(category->title, category),
    subcategory,
    unit,
    price,
    mrp,
    "inStock": coalesce(inStock, true),
    badge,
    subtitle,
    description,
    shelfLife,
    storageTip,
    countryOfOrigin,
    isImported,
    returnPolicy,
    showNutrition,
    nutrition,
    variants,
    sellerOverride,
    extraSections,
    "imageUrl": image.asset->url,
    "galleryUrls": gallery[].asset->url
  }`;

  const results = await fetchSanityQuery(query);
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  return results.map((item) => {
    const mainImage = item.imageUrl
      ? `${item.imageUrl}?auto=format&w=640&h=440&fit=crop&q=80`
      : DEFAULT_FALLBACK_IMAGE;
    const gallery = Array.isArray(item.galleryUrls) && item.galleryUrls.length > 0
      ? [
          mainImage,
          ...item.galleryUrls
            .filter(Boolean)
            .map((u) => `${u}?auto=format&w=640&h=440&fit=crop&q=80`),
        ]
      : [mainImage];

    return {
      id: item.id,
      name: item.name,
      sku: item.sku || null,
      category: item.category || 'Uncategorized',
      subcategory: item.subcategory || null,
      unit: item.unit,
      price: Number(item.price) || 0,
      mrp: item.mrp ? Number(item.mrp) : null,
      inStock: Boolean(item.inStock),
      badge: item.badge || null,
      subtitle: item.subtitle || null,
      description: item.description || null,
      shelfLife: item.shelfLife || null,
      storageTip: item.storageTip || null,
      countryOfOrigin: item.countryOfOrigin || null,
      isImported: Boolean(item.isImported),
      returnPolicy: item.returnPolicy || null,
      showNutrition: typeof item.showNutrition === 'boolean' ? item.showNutrition : null,
      nutrition: item.nutrition || null,
      variants: Array.isArray(item.variants) ? item.variants : null,
      sellerOverride: item.sellerOverride || null,
      extraSections: Array.isArray(item.extraSections) ? item.extraSections : null,
      image: mainImage,
      gallery,
    };
  });
}

/**
 * Fetches ordered categories & optional subcategories from Sanity CMS.
 */
export async function fetchSanityCategories() {
  const query = `*[_type == "category"] | order(order asc, title asc) {
    title,
    subcategories,
    "imageUrl": image.asset->url
  }`;

  const results = await fetchSanityQuery(query);
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }
  return results.map((cat) => ({
    ...cat,
    imageUrl: cat.imageUrl
      ? `${cat.imageUrl}?auto=format&w=240&h=240&fit=crop&q=80`
      : null,
  }));
}

/**
 * Fetches live Today's Offers from Sanity CMS.
 * Returns null if Sanity has no published offers yet (so local JSON fallback is used).
 */
export async function fetchSanityOffers() {
  const query = `*[_type == "offer"] | order(_createdAt desc) {
    "id": _id,
    badge,
    title,
    subtitle,
    highlight
  }`;

  const results = await fetchSanityQuery(query);
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }
  return results;
}

/**
 * Fetches optional live Festival Theme & Home Shelves config from Sanity CMS.
 * Returns null if no `homeTheme` document exists yet (defaults in config.js are used).
 */
export async function fetchSanityHomeConfig() {
  const query = `*[_type == "homeTheme"][0] {
    key,
    badge,
    title,
    subtitle,
    animationStyle,
    showBento,
    bentoCards[] {
      pill,
      title,
      subtitle,
      category,
      emoji,
      "imageUrl": image.asset->url
    },
    dealsSection {
      enabled,
      title,
      tag,
      maxPrice,
      limit,
      "productIds": products[]._ref
    },
    shelves,
    festiveSection {
      enabled,
      theme,
      badge,
      title,
      subtitle,
      category,
      badgeMatch,
      limit,
      "productIds": products[]._ref
    }
  }`;

  const result = await fetchSanityQuery(query);
  if (!result || typeof result !== 'object') {
    return null;
  }
  if (Array.isArray(result.bentoCards)) {
    result.bentoCards = result.bentoCards.map((card) => ({
      ...card,
      imageUrl: card.imageUrl
        ? `${card.imageUrl}?auto=format&w=320&h=320&fit=crop&q=80`
        : null,
    }));
  }
  return result;
}

/**
 * Fetches optional global Product Detail Page (PDP) settings from Sanity CMS.
 * Returns null if no `pdpSettings` document exists yet (defaults in config.js are used).
 */
export async function fetchSanityPdpSettings() {
  const query = `*[_type == "pdpSettings"][0] {
    sellerName,
    sellerAddress,
    fssaiLicense,
    defaultOrigin,
    returnPolicy,
    returnPolicyShort,
    nonFoodCategories,
    trustBadges,
    extraSections
  }`;

  const result = await fetchSanityQuery(query);
  if (!result || typeof result !== 'object') {
    return null;
  }
  return result;
}
