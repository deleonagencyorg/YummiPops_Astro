import { getFooterLabels, type FooterLabels } from './footer';
import { getHomePage, getPageBanners } from './pages';
import { getGalleryImages, type GalleryItem } from './gallery';
import { getNavigation, type MenuItem } from './navigation';
import { getAllNews } from './news';
import { getAllProducts } from './products';
import { getAllRecipes } from './recipes';
import { getSocialMediaLinks, socialUrl, type SocialMediaLink } from './social-media';
import { getAboutTimeline, getStockists, type StockistView } from './sections';

export async function preferList<T>(load: () => Promise<T[]>, _local: T[]): Promise<T[]> {
  return load();
}

export function productsOr(locale: string): Promise<any[]> {
  return getAllProducts(locale);
}

export function recipesOr(locale: string): Promise<any[]> {
  return getAllRecipes(locale);
}

export async function newsOr(locale: string): Promise<any[]> {
  const items = await getAllNews(locale);
  return items.map((item) => ({
    ...item,
    id: item.slug || item.id,
    slug: item.slug || item.id,
    published_date: item.publishedAt ? String(item.publishedAt).slice(0, 10) : '',
    image: typeof item.image === 'string' ? item.image : '',
    preview: item.previewImage || (typeof item.image === 'string' ? item.image : ''),
  }));
}

export function galleryOr(locale: string, local: GalleryItem[]): Promise<GalleryItem[]> {
  return preferList(() => getGalleryImages(locale), local);
}

export function stockistsOr(locale: string): Promise<StockistView[]> {
  return getStockists(locale);
}

export function footerLabels(locale: string): Promise<FooterLabels> {
  return getFooterLabels(locale);
}

export async function menuOr(locale: string): Promise<MenuItem[]> {
  const navigation = await getNavigation(locale);
  return navigation.items.map((item) => ({ ...item, show: true }));
}

export function socialOf(locale: string): Promise<SocialMediaLink[]> {
  return getSocialMediaLinks(locale);
}

export function socialValue(links: SocialMediaLink[], platform: string): string {
  return socialUrl(links, platform);
}

export async function bannersOr<T>(locale: string): Promise<T[]> {
  const banners = getPageBanners(await getHomePage(locale));
  return banners.map((banner) => ({
    desktop: banner.desktop,
    mobile: banner.mobile,
    alt: banner.alt,
    title: banner.title,
    subtitle: banner.subtitle || banner.description,
    description: banner.description,
    link: banner.link || '',
    url: banner.link || '',
    type: banner.type,
    preview: '',
  })) as T[];
}

export async function timelineOr(
  locale: string,
  local: Array<{ year: string; image: string; text: string }>,
): Promise<Array<{ year: string; image: string; text: string }>> {
  try {
    const timeline = await getAboutTimeline(locale);
    if (timeline.length === 0) return local;
    return timeline.map((item) => ({ year: item.year, text: item.text, image: item.imageUrl }));
  } catch {
    return local;
  }
}
