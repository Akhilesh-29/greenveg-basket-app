/**
 * Built-in per-100g nutritional lookup for common Indian fruits, vegetables,
 * leafy greens, herbs, and dairy staples.
 * Used automatically when a food product does not specify custom Sanity nutrition.
 */

const PRODUCE_NUTRITION_TABLE = [
  { keywords: ['apple'], nutrition: { energy: '52 kcal', carbs: '13.8 g', sugars: '10.4 g', fiber: '2.4 g', protein: '0.3 g', fat: '0.2 g' }, highlights: ['Vitamin C', 'Dietary Fiber', 'Antioxidants'] },
  { keywords: ['banana'], nutrition: { energy: '89 kcal', carbs: '22.8 g', sugars: '12.2 g', fiber: '2.6 g', protein: '1.1 g', fat: '0.3 g' }, highlights: ['Potassium', 'Vitamin B6', 'Instant Energy'] },
  { keywords: ['orange', 'mosambi', 'kinnow', 'mandarin'], nutrition: { energy: '47 kcal', carbs: '11.8 g', sugars: '9.4 g', fiber: '2.4 g', protein: '0.9 g', fat: '0.1 g' }, highlights: ['High Vitamin C', 'Immunity Boost', 'Hydrating'] },
  { keywords: ['pomegranate', 'anar'], nutrition: { energy: '83 kcal', carbs: '18.7 g', sugars: '13.7 g', fiber: '4.0 g', protein: '1.7 g', fat: '1.2 g' }, highlights: ['Antioxidants', 'Iron', 'Vitamin C'] },
  { keywords: ['papaya'], nutrition: { energy: '43 kcal', carbs: '10.8 g', sugars: '7.8 g', fiber: '1.7 g', protein: '0.5 g', fat: '0.3 g' }, highlights: ['Digestive Enzymes', 'Vitamin A', 'Vitamin C'] },
  { keywords: ['mango'], nutrition: { energy: '60 kcal', carbs: '15.0 g', sugars: '13.7 g', fiber: '1.6 g', protein: '0.8 g', fat: '0.4 g' }, highlights: ['Vitamin A', 'Vitamin C', 'Folate'] },
  { keywords: ['grape'], nutrition: { energy: '69 kcal', carbs: '18.1 g', sugars: '15.5 g', fiber: '0.9 g', protein: '0.7 g', fat: '0.2 g' }, highlights: ['Resveratrol', 'Vitamin K', 'Antioxidants'] },
  { keywords: ['watermelon'], nutrition: { energy: '30 kcal', carbs: '7.6 g', sugars: '6.2 g', fiber: '0.4 g', protein: '0.6 g', fat: '0.2 g' }, highlights: ['92% Water', 'Lycopene', 'Low Calorie'] },
  { keywords: ['guava', 'amrood'], nutrition: { energy: '68 kcal', carbs: '14.3 g', sugars: '8.9 g', fiber: '5.4 g', protein: '2.6 g', fat: '1.0 g' }, highlights: ['4x Vitamin C', 'High Fiber', 'Potassium'] },
  { keywords: ['pineapple'], nutrition: { energy: '50 kcal', carbs: '13.1 g', sugars: '9.9 g', fiber: '1.4 g', protein: '0.5 g', fat: '0.1 g' }, highlights: ['Bromelain', 'Vitamin C', 'Manganese'] },
  { keywords: ['kiwi'], nutrition: { energy: '61 kcal', carbs: '14.7 g', sugars: '9.0 g', fiber: '3.0 g', protein: '1.1 g', fat: '0.5 g' }, highlights: ['Vitamin C', 'Vitamin K', 'Fiber'] },
  { keywords: ['amla', 'gooseberry'], nutrition: { energy: '44 kcal', carbs: '10.2 g', sugars: '1.5 g', fiber: '4.3 g', protein: '0.9 g', fat: '0.6 g' }, highlights: ['Immunity Booster', 'Rich in Vitamin C', 'Antioxidants'] },
  { keywords: ['coconut'], nutrition: { energy: '354 kcal', carbs: '15.2 g', sugars: '6.2 g', fiber: '9.0 g', protein: '3.3 g', fat: '33.5 g' }, highlights: ['Healthy MCTs', 'Manganese', 'Fiber'] },
  { keywords: ['tomato'], nutrition: { energy: '18 kcal', carbs: '3.9 g', sugars: '2.6 g', fiber: '1.2 g', protein: '0.9 g', fat: '0.2 g' }, highlights: ['Lycopene', 'Vitamin C', 'Low Calorie'] },
  { keywords: ['onion'], nutrition: { energy: '40 kcal', carbs: '9.3 g', sugars: '4.2 g', fiber: '1.7 g', protein: '1.1 g', fat: '0.1 g' }, highlights: ['Quercetin', 'Vitamin B6', 'Prebiotic Fiber'] },
  { keywords: ['potato', 'aloo'], nutrition: { energy: '77 kcal', carbs: '17.5 g', sugars: '0.8 g', fiber: '2.2 g', protein: '2.0 g', fat: '0.1 g' }, highlights: ['Potassium', 'Vitamin B6', 'Vitamin C'] },
  { keywords: ['sweet potato'], nutrition: { energy: '86 kcal', carbs: '20.1 g', sugars: '4.2 g', fiber: '3.0 g', protein: '1.6 g', fat: '0.1 g' }, highlights: ['Beta-Carotene', 'Complex Carbs', 'Fiber'] },
  { keywords: ['carrot', 'gajar'], nutrition: { energy: '41 kcal', carbs: '9.6 g', sugars: '4.7 g', fiber: '2.8 g', protein: '0.9 g', fat: '0.2 g' }, highlights: ['Vitamin A', 'Eye Health', 'Fiber'] },
  { keywords: ['beetroot'], nutrition: { energy: '43 kcal', carbs: '9.6 g', sugars: '6.8 g', fiber: '2.8 g', protein: '1.6 g', fat: '0.2 g' }, highlights: ['Nitrates', 'Folate', 'Iron'] },
  { keywords: ['radish', 'mooli'], nutrition: { energy: '16 kcal', carbs: '3.4 g', sugars: '1.9 g', fiber: '1.6 g', protein: '0.7 g', fat: '0.1 g' }, highlights: ['Very Low Calorie', 'Vitamin C', 'Hydrating'] },
  { keywords: ['brinjal', 'eggplant', 'baingan'], nutrition: { energy: '25 kcal', carbs: '5.9 g', sugars: '3.5 g', fiber: '3.0 g', protein: '1.0 g', fat: '0.2 g' }, highlights: ['Dietary Fiber', 'Anthocyanins', 'Low Calorie'] },
  { keywords: ['bhindi', 'okra', 'ladies finger'], nutrition: { energy: '33 kcal', carbs: '7.5 g', sugars: '1.5 g', fiber: '3.2 g', protein: '1.9 g', fat: '0.2 g' }, highlights: ['Folate', 'Vitamin K', 'High Fiber'] },
  { keywords: ['capsicum', 'bell pepper'], nutrition: { energy: '26 kcal', carbs: '6.0 g', sugars: '4.2 g', fiber: '2.1 g', protein: '1.0 g', fat: '0.3 g' }, highlights: ['Rich in Vitamin C', 'Vitamin A', 'Low Calorie'] },
  { keywords: ['cucumber', 'kheera'], nutrition: { energy: '15 kcal', carbs: '3.6 g', sugars: '1.7 g', fiber: '0.5 g', protein: '0.7 g', fat: '0.1 g' }, highlights: ['95% Water', 'Hydrating', 'Vitamin K'] },
  { keywords: ['cauliflower', 'gobi'], nutrition: { energy: '25 kcal', carbs: '5.0 g', sugars: '1.9 g', fiber: '2.0 g', protein: '1.9 g', fat: '0.3 g' }, highlights: ['Vitamin C', 'Choline', 'Low Carb'] },
  { keywords: ['cabbage', 'patta gobi'], nutrition: { energy: '25 kcal', carbs: '5.8 g', sugars: '3.2 g', fiber: '2.5 g', protein: '1.3 g', fat: '0.1 g' }, highlights: ['Vitamin K', 'Vitamin C', 'Gut Friendly'] },
  { keywords: ['broccoli'], nutrition: { energy: '34 kcal', carbs: '6.6 g', sugars: '1.7 g', fiber: '2.6 g', protein: '2.8 g', fat: '0.4 g' }, highlights: ['High Protein Veg', 'Vitamin C & K', 'Sulforaphane'] },
  { keywords: ['peas', 'matar'], nutrition: { energy: '81 kcal', carbs: '14.5 g', sugars: '5.7 g', fiber: '5.7 g', protein: '5.4 g', fat: '0.4 g' }, highlights: ['Plant Protein', 'High Fiber', 'Vitamin K'] },
  { keywords: ['beans', 'french beans'], nutrition: { energy: '31 kcal', carbs: '7.0 g', sugars: '3.3 g', fiber: '2.7 g', protein: '1.8 g', fat: '0.2 g' }, highlights: ['Vitamin K', 'Folate', 'Fiber'] },
  { keywords: ['bottle gourd', 'lauki', 'sorakaya'], nutrition: { energy: '14 kcal', carbs: '3.4 g', sugars: '1.2 g', fiber: '0.5 g', protein: '0.6 g', fat: '0.0 g' }, highlights: ['Light & Cooling', 'Hydrating', 'Low Calorie'] },
  { keywords: ['bitter gourd', 'karela'], nutrition: { energy: '17 kcal', carbs: '3.7 g', sugars: '1.0 g', fiber: '2.8 g', protein: '1.0 g', fat: '0.2 g' }, highlights: ['Blood Sugar Friendly', 'Vitamin C', 'Iron'] },
  { keywords: ['ridge gourd', 'turai', 'beerakaya'], nutrition: { energy: '20 kcal', carbs: '4.4 g', sugars: '1.5 g', fiber: '1.2 g', protein: '1.2 g', fat: '0.2 g' }, highlights: ['Easy to Digest', 'Low Calorie', 'Vitamin C'] },
  { keywords: ['pumpkin', 'kaddu'], nutrition: { energy: '26 kcal', carbs: '6.5 g', sugars: '2.8 g', fiber: '0.5 g', protein: '1.0 g', fat: '0.1 g' }, highlights: ['Vitamin A', 'Beta-Carotene', 'Potassium'] },
  { keywords: ['sweet corn', 'corn'], nutrition: { energy: '86 kcal', carbs: '18.7 g', sugars: '6.3 g', fiber: '2.0 g', protein: '3.3 g', fat: '1.4 g' }, highlights: ['Energy Rich', 'B Vitamins', 'Lutein'] },
  { keywords: ['mushroom'], nutrition: { energy: '22 kcal', carbs: '3.3 g', sugars: '2.0 g', fiber: '1.0 g', protein: '3.1 g', fat: '0.3 g' }, highlights: ['Plant Protein', 'B Vitamins', 'Selenium'] },
  { keywords: ['garlic', 'lahsun'], nutrition: { energy: '149 kcal', carbs: '33.1 g', sugars: '1.0 g', fiber: '2.1 g', protein: '6.4 g', fat: '0.5 g' }, highlights: ['Allicin', 'Immunity Support', 'Manganese'] },
  { keywords: ['ginger', 'adrak'], nutrition: { energy: '80 kcal', carbs: '17.8 g', sugars: '1.7 g', fiber: '2.0 g', protein: '1.8 g', fat: '0.8 g' }, highlights: ['Gingerol', 'Digestive Aid', 'Anti-Inflammatory'] },
  { keywords: ['lemon', 'nimbu', 'lime'], nutrition: { energy: '29 kcal', carbs: '9.3 g', sugars: '2.5 g', fiber: '2.8 g', protein: '1.1 g', fat: '0.3 g' }, highlights: ['Vitamin C', 'Citric Acid', 'Refreshing'] },
  { keywords: ['chilli', 'mirchi'], nutrition: { energy: '40 kcal', carbs: '8.8 g', sugars: '5.3 g', fiber: '1.5 g', protein: '1.9 g', fat: '0.4 g' }, highlights: ['Capsaicin', 'Vitamin C', 'Metabolism'] },
  { keywords: ['palak', 'spinach'], nutrition: { energy: '23 kcal', carbs: '3.6 g', sugars: '0.4 g', fiber: '2.2 g', protein: '2.9 g', fat: '0.4 g' }, highlights: ['Rich in Iron', 'Vitamin A & K', 'Folate'] },
  { keywords: ['coriander', 'dhania'], nutrition: { energy: '23 kcal', carbs: '3.7 g', sugars: '0.9 g', fiber: '2.8 g', protein: '2.1 g', fat: '0.5 g' }, highlights: ['Antioxidants', 'Vitamin K', 'Fresh Aroma'] },
  { keywords: ['mint', 'pudina'], nutrition: { energy: '44 kcal', carbs: '8.4 g', sugars: '0.0 g', fiber: '6.8 g', protein: '3.3 g', fat: '0.7 g' }, highlights: ['Cooling & Digestive', 'Iron', 'Vitamin A'] },
  { keywords: ['methi', 'fenugreek'], nutrition: { energy: '49 kcal', carbs: '6.0 g', sugars: '0.0 g', fiber: '4.0 g', protein: '4.4 g', fat: '0.9 g' }, highlights: ['Iron & Calcium', 'High Fiber', 'Plant Protein'] },
  { keywords: ['curry leaves', 'kadi patta'], nutrition: { energy: '108 kcal', carbs: '18.7 g', sugars: '0.0 g', fiber: '6.4 g', protein: '6.1 g', fat: '1.0 g' }, highlights: ['Iron & Calcium', 'Hair & Gut Health', 'Antioxidants'] },
  { keywords: ['milk'], nutrition: { energy: '62 kcal', carbs: '4.8 g', sugars: '4.8 g', fiber: '0.0 g', protein: '3.2 g', fat: '3.5 g' }, highlights: ['Calcium', 'Protein', 'Vitamin B12'] },
  { keywords: ['curd', 'yogurt', 'dahi'], nutrition: { energy: '60 kcal', carbs: '4.7 g', sugars: '4.7 g', fiber: '0.0 g', protein: '3.5 g', fat: '3.3 g' }, highlights: ['Probiotics', 'Calcium', 'Gut Health'] },
  { keywords: ['paneer'], nutrition: { energy: '265 kcal', carbs: '1.2 g', sugars: '0.5 g', fiber: '0.0 g', protein: '18.3 g', fat: '20.8 g' }, highlights: ['High Protein', 'Calcium Rich', 'Fresh Dairy'] },
  { keywords: ['ghee'], nutrition: { energy: '897 kcal', carbs: '0.0 g', sugars: '0.0 g', fiber: '0.0 g', protein: '0.0 g', fat: '99.5 g' }, highlights: ['Vitamin A & E', 'Healthy Fats', 'Traditional'] },
  { keywords: ['butter'], nutrition: { energy: '717 kcal', carbs: '0.1 g', sugars: '0.1 g', fiber: '0.0 g', protein: '0.9 g', fat: '81.1 g' }, highlights: ['Vitamin A', 'Rich Taste', 'Dairy Fat'] },
  { keywords: ['egg'], nutrition: { energy: '155 kcal', carbs: '1.1 g', sugars: '1.1 g', fiber: '0.0 g', protein: '12.6 g', fat: '10.6 g' }, highlights: ['Complete Protein', 'Choline', 'Vitamin D'] },
];

/**
 * Determines whether a category is a non-food / non-eatery category.
 */
export function isNonFoodCategory(category, nonFoodCategories = []) {
  if (!category) return false;
  const catLower = String(category).toLowerCase();
  return nonFoodCategories.some((nf) => catLower.includes(String(nf).toLowerCase()));
}

/**
 * Resolves nutritional information for a product using priority:
 * 1. Explicit hide (`showNutrition === false` or `nutritionMode === 'hide'`) -> null
 * 2. Non-food category (unless `showNutrition === true` / `nutritionMode === 'show'`) -> null
 * 3. Custom Sanity nutrition fields -> returned directly
 * 4. Built-in produce nutrition table match -> returned automatically
 * 5. Otherwise -> null
 */
export function resolveProductNutrition(product, pdpConfig = {}) {
  if (!product) return null;

  if (product.showNutrition === false || product.nutritionMode === 'hide') {
    return null;
  }

  const nonFood = isNonFoodCategory(product.category, pdpConfig.nonFoodCategories || []);
  const forceShow = product.showNutrition === true || product.nutritionMode === 'show';
  if (nonFood && !forceShow) {
    return null;
  }

  const custom = product.nutrition;
  if (custom && typeof custom === 'object') {
    const hasValues = ['energy', 'carbs', 'sugars', 'fiber', 'protein', 'fat'].some(
      (k) => custom[k] !== undefined && custom[k] !== null && String(custom[k]).trim() !== ''
    );
    if (hasValues) {
      return {
        energy: custom.energy || '—',
        carbs: custom.carbs || '—',
        sugars: custom.sugars || null,
        fiber: custom.fiber || '—',
        protein: custom.protein || '—',
        fat: custom.fat || '—',
        highlights: Array.isArray(custom.highlights) ? custom.highlights : [],
        isAuto: false,
      };
    }
  }

  const nameLower = String(product.name || '').toLowerCase();
  const match = PRODUCE_NUTRITION_TABLE.find((entry) =>
    entry.keywords.some((kw) => nameLower.includes(kw))
  );

  if (match) {
    return {
      ...match.nutrition,
      highlights: match.highlights,
      isAuto: true,
    };
  }

  return null;
}
