import { getEvery } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { cached, cmsFailure } from './runtime';

interface CmsSiteText {
  key: string;
  value: string;
}

export type SiteTextMap = Record<string, string>;

export function getSiteTextMap(locale: string = 'es'): Promise<SiteTextMap> {
  const language = cmsLocale(locale);
  return cached(`site-texts:${language}`, async () => {
    try {
      const items = await getEvery<CmsSiteText>(
        'v1/site-texts',
        withSiteFilter({ languageCode: language }),
        500,
      );
      const result: SiteTextMap = {};
      for (const item of items) {
        if (item.key) result[item.key] = item.value ?? '';
      }
      return result;
    } catch (error) {
      return cmsFailure('site-texts', error, {});
    }
  });
}

export function text(map: SiteTextMap, key: string): string {
  return map[key] ?? '';
}
