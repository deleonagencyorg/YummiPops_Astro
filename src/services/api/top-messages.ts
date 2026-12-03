import { cmsClient } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { cached, cmsFailure } from './runtime';

export interface TopMessage {
  id: string;
  title: string;
  link: string;
  order: number;
}

interface TopMessageListResponse {
  data: Array<Partial<TopMessage>>;
}

export function getTopMessages(locale: string = 'es'): Promise<TopMessage[]> {
  const language = cmsLocale(locale);
  return cached(`top-messages:${language}`, async () => {
    try {
      const response = await cmsClient.get<TopMessageListResponse>(
        'v1/top-messages',
        withSiteFilter({ languageCode: language })
      );
      return (response.data ?? [])
        .filter((item) => item.title?.trim())
        .map((item, index) => ({
          id: item.id || `message-${index}`,
          title: (item.title || '').trim(),
          link: item.link?.trim() || '',
          order: item.order ?? index,
        }))
        .sort((a, b) => a.order - b.order);
    } catch (error) {
      return cmsFailure('top-messages', error, []);
    }
  });
}
