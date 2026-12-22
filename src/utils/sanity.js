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
    "category": coalesce(category->title, category),
    subcategory,
    unit,
    price,
    "inStock": coalesce(inStock, true),
    badge,
    "imageUrl": image.asset->url
  }`;

  const results = await fetchSanityQuery(query);
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  return results.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category || 'Uncategorized',
    subcategory: item.subcategory || null,
    unit: item.unit,
    price: Number(item.price) || 0,
    inStock: Boolean(item.inStock),
    badge: item.badge || null,
    image: item.imageUrl
      ? `${item.imageUrl}?auto=format&w=640&h=440&fit=crop&q=80`
      : DEFAULT_FALLBACK_IMAGE,
  }));
}

/**
 * Fetches ordered categories & optional subcategories from Sanity CMS.
 */
export async function fetchSanityCategories() {
  const query = `*[_type == "category"] | order(order asc, title asc) {
    title,
    subcategories
  }`;

  const results = await fetchSanityQuery(query);
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }
  return results;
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
    shelves
  }`;

  const result = await fetchSanityQuery(query);
  if (!result || typeof result !== 'object') {
    return null;
  }
  return result;
}
