import { getEvery } from "./client";
import { cmsLocale, withSiteFilter } from "./config";
import { cached, cmsFailure } from "./runtime";
import type { Recipe, CMSRecipeRaw } from "./types";

function mapRecipe(item: CMSRecipeRaw): Recipe {
  const image = typeof item.image === "string" ? item.image : item.image?.url || "";
  const slug = item.slug || item.id;
  const isNew = item.isNew === true;

  return {
    id: slug,
    cmsId: item.id,
    slug,
    title: item.title,
    description: item.description || "",
    image,
    "preview-image": item.previewImage || image,
    previewImage: item.previewImage || image,
    preparation_time: item.preparationTime ?? 0,
    people: item.people || "",
    difficulty: item.difficulty || "",
    ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
    instructions: Array.isArray(item.instructions) ? item.instructions : [],
    chef_tips: Array.isArray(item.chefTips) ? item.chefTips : [],
    category: item.category || "",
    type: item.type || "",
    gallery: Array.isArray(item.gallery) ? item.gallery : [],
    video: item.video || "",
    date: item.date ? item.date.slice(0, 10) : "",
    brand: (item.brands ?? []).map((brand) => brand.slug),
    products: (item.products ?? []).map((product) => product.slug),
    product: (item.products ?? []).map((product) => product.slug),
    new: isNew,
    isNew,
  };
}

export function getAllRecipes(locale: string = "es"): Promise<Recipe[]> {
  const language = cmsLocale(locale);
  return cached(`recipes:${language}`, async () => {
    try {
      const items = await getEvery<CMSRecipeRaw>(
        "v1/recipes",
        withSiteFilter({ languageCode: language })
      );
      return items.map(mapRecipe);
    } catch (error) {
      return cmsFailure("recipes", error, []);
    }
  });
}

export async function getRecipeBySlug(slug: string, locale: string = "es"): Promise<Recipe | null> {
  const recipes = await getAllRecipes(locale);
  return recipes.find((recipe) => recipe.slug === slug || recipe.id === slug || recipe.cmsId === slug) || null;
}
