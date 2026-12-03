import type { RequestLocaleContext } from './requestContext';
import { buildCommonTranslations } from './commonTranslations';
import esNews from '../locales/es/news.json';
import enNews from '../locales/en/news.json';
import esBrands from '../locales/es/brands.json';
import enBrands from '../locales/en/brands.json';
import esNewProducts from '../locales/es/newproducts.json';
import enNewProducts from '../locales/en/newproducts.json';
import esGallery from '../locales/es/gallery.json';
import enGallery from '../locales/en/gallery.json';
import esAboutUs from '../locales/es/aboutus.json';
import enAboutUs from '../locales/en/aboutus.json';
import esBlog from '../locales/es/blog.json';
import enBlog from '../locales/en/blog.json';

const localTranslations = {
  es: {
    news: esNews,
    brands: esBrands,
    newproducts: esNewProducts,
    gallery: esGallery,
    aboutus: esAboutUs,
    blog: esBlog,
  },
  en: {
    news: enNews,
    brands: enBrands,
    newproducts: enNewProducts,
    gallery: enGallery,
    aboutus: enAboutUs,
    blog: enBlog,
  },
} as const;

export type Locale = 'es' | 'en';
export type TranslationKey = string;

declare global {
  interface Window {
    __cmsCommonTexts?: Partial<Record<Locale, Record<string, string>>>;
    __cmsCommonLocale?: Locale;
  }
}

const locales: Record<Locale, true> = { es: true, en: true };

export function cmsText(key: string, locale?: Locale): string {
  const value = t(key, { locale });
  return typeof value === 'string' ? value : '';
}

export function t(key: TranslationKey, options?: { locale?: Locale; namespace?: string }): any {
  const locale = options?.locale || getLocale();
  const namespace = options?.namespace || 'common';
  const local = localTranslations[locale]?.[namespace as keyof typeof localTranslations.es];
  const tree = buildCommonTranslations(getCurrentCommonTexts(locale));
  let result: unknown = local ?? (namespace === 'common' ? tree : tree[namespace]);

  if (!key) {
    return result && typeof result === 'object' ? result : {};
  }
  if (!result || typeof result !== 'object') return undefined;

  for (const part of key.split('.')) {
    if (result && typeof result === 'object' && part in result) {
      result = Reflect.get(result, part);
    } else {
      return undefined;
    }
  }

  if (typeof result === 'string' || typeof result === 'number' || typeof result === 'boolean') {
    return String(result);
  }
  return result ?? undefined;
}

export function getCurrentCommonTexts(locale: Locale = getLocale()): Record<string, string> {
  if (typeof window !== 'undefined') {
    return window.__cmsCommonTexts?.[locale] ?? {};
  }
  const store = globalThis.__requestLocale?.getStore();
  if (!store?.commonTexts || store.locale !== locale) return {};
  return store.commonTexts;
}

export function setLocale(locale: Locale): void {
  if (!(locale in locales)) return;
  if (typeof window !== 'undefined') window.__cmsCommonLocale = locale;
  const store = requestLocaleStore();
  if (store) {
    store.locale = locale;
    return;
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem('locale', locale);
    window.dispatchEvent(new CustomEvent('localeChanged', { detail: { locale } }));
  }
}

export function getLocale(): Locale {
  return requestLocaleStore()?.locale
    ?? (typeof window !== 'undefined' ? window.__cmsCommonLocale : undefined)
    ?? 'es';
}

function requestLocaleStore(): RequestLocaleContext | undefined {
  return globalThis.__requestLocale?.getStore();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'locale' && (event.newValue === 'es' || event.newValue === 'en')) {
      window.__cmsCommonLocale = event.newValue;
      window.location.reload();
    }
  });
}

export default { t, setLocale, getLocale };
