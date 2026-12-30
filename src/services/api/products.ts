import { getEvery } from "./client";
import { cmsLocale, withSiteFilter } from "./config";
import { cached, cmsFailure } from "./runtime";
import type { Product, CMSProductRaw } from "./types";

function normalizeNutrition(nutrition: CMSProductRaw["nutrition"]) {
  if (!nutrition || typeof nutrition !== "object") return undefined;
  const rows = Array.isArray(nutrition.rows) ? nutrition.rows.filter((row: any) => row?.label || row?.value) : [];
  const hasContent = rows.length > 0 || Boolean(nutrition.title || nutrition.serving || nutrition.disclaimer);
  return hasContent ? { ...nutrition, rows } : undefined;
}

function mapProduct(item: CMSProductRaw): Product {
  const image = typeof item.image === "string" ? item.image : item.image?.url || "";
  const backgroundColor = item.backgroundColor || "";
  const headerTextColor = item.headerTextColor || "";
  const textColor = item.textColor || "";
  const colorButton = item.colorButton || "";
  const slug = item.slug || item.id;
  const isNew = item.isNew === true;

  const sizes = Array.isArray(item.sizes) ? item.sizes : [];
  const rawWeights = Array.isArray(item.weight) ? item.weight.filter(Boolean) : [];
  const weight = rawWeights.length > 0
    ? rawWeights
    : sizes.map((size) => (typeof size === "string" ? size : size?.value || "")).filter(Boolean);

  return {
    id: slug,
    cmsId: item.id,
    slug,
    name: item.name,
    category: item.category || "",
    image,
    imageMobile: item.imageMobile || "",
    description: item.description || "",
    short_description: item.nameDescription || item.shortDescription || item.short_description || "",
    available: item.available || "",
    background_image: item.backgroundImage || "",
    background_color: backgroundColor,
    backgroundColor,
    background_product: backgroundColor,
    header_background: backgroundColor,
    header_color: headerTextColor,
    header_text_color: headerTextColor,
    headerTextColor,
    text_color: textColor,
    textColor,
    color_button: colorButton,
    colorButton,
    weight,
    sizes,
    nutrition: normalizeNutrition(item.nutrition),
    brandId: item.brandId,
    new: isNew,
    isNew,
    isnew: isNew,
    is_new: isNew,
  };
}

export function getAllProducts(locale: string = "es"): Promise<Product[]> {
  const language = cmsLocale(locale);
  return cached(`products:${language}`, async () => {
    try {
      const items = await getEvery<CMSProductRaw>(
        "v1/products",
        withSiteFilter({ languageCode: language })
      );
      return items.map(mapProduct);
    } catch (error) {
      return cmsFailure("products", error, []);
    }
  });
}

export async function getProductBySlug(slug: string, locale: string = "es"): Promise<Product | null> {
  const products = await getAllProducts(locale);
  return products.find((product) => product.slug === slug || product.id === slug || product.cmsId === slug) || null;
}
