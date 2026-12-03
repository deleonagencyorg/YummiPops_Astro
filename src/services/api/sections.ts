import { cmsClient } from './client';
import { cmsLocale, withSiteFilter } from './config';
import { mediaUrl, videoPlaybackUrl, type CmsMultimedia } from './multimedia';
import { cached, cmsFailure } from './runtime';

interface SectionResponse<T> {
  data: T[];
}

interface CmsHomeVideo {
  id: string;
  title: string;
  description: string;
  video?: CmsMultimedia | null;
  image?: CmsMultimedia | null;
}

interface CmsAboutTimelineItem {
  year: string;
  title: string;
  text: string;
  image?: CmsMultimedia | null;
  mobileImage?: CmsMultimedia | null;
}

export interface HomeVideoView {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  imageUrl: string;
}

export interface AboutTimelineItemView {
  year: string;
  title: string;
  text: string;
  imageUrl: string;
  mobileImageUrl: string;
}

function loadSection<T, R>(
  endpoint: string,
  locale: string,
  map: (item: T) => R,
  extra: Record<string, string> = {},
): Promise<R[]> {
  const language = cmsLocale(locale);
  const extraKey = Object.entries(extra).map(([key, value]) => `${key}=${value}`).join('&');
  return cached(`${endpoint}:${language}:${extraKey}`, async () => {
    try {
      const response = await cmsClient.get<SectionResponse<T>>(
        endpoint,
        withSiteFilter({ languageCode: language, ...extra }),
      );
      return (response.data ?? []).map(map);
    } catch (error) {
      return cmsFailure(endpoint, error, [] as R[]);
    }
  });
}

export function getHomeVideos(locale: string = 'es'): Promise<HomeVideoView[]> {
  return loadSection<CmsHomeVideo, HomeVideoView>('v1/home-videos', locale, (item) => ({
    id: item.id,
    title: item.title || '',
    description: item.description || '',
    videoUrl: videoPlaybackUrl(item.video),
    imageUrl: mediaUrl(item.image),
  }));
}

export function getAboutTimeline(locale: string = 'es'): Promise<AboutTimelineItemView[]> {
  return loadSection<CmsAboutTimelineItem, AboutTimelineItemView>('v1/about-timeline', locale, (item) => ({
    year: item.year || '',
    title: item.title || '',
    text: item.text || '',
    imageUrl: mediaUrl(item.image),
    mobileImageUrl: mediaUrl(item.mobileImage) || mediaUrl(item.image),
  }));
}

interface CmsFooterLink {
  label: string;
  url: string;
}

export interface FooterLinkView {
  text: string;
  href: string;
}

export function getFooterLinks(locale: string = 'es'): Promise<FooterLinkView[]> {
  return loadSection<CmsFooterLink, FooterLinkView>('v1/footer-links', locale, (item) => ({
    text: item.label || '',
    href: item.url || '#',
  }));
}

interface CmsDeliveryApp {
  name: string;
  url: string;
  icon?: CmsMultimedia | null;
}

export interface DeliveryAppView {
  app_name: string;
  app_url: string;
  app_icon: string;
}

export function getDeliveryApps(locale: string = 'es'): Promise<DeliveryAppView[]> {
  return loadSection<CmsDeliveryApp, DeliveryAppView>('v1/delivery-apps', locale, (item) => ({
    app_name: item.name || '',
    app_url: item.url || '',
    app_icon: mediaUrl(item.icon),
  }), { section: 'delivery' });
}

export interface StockistView {
  id: string;
  name: string;
  link: string;
  icon: string;
}

export function getStockists(locale: string = 'es'): Promise<StockistView[]> {
  return loadSection<CmsDeliveryApp, StockistView>('v1/delivery-apps', locale, (item) => ({
    id: (item.name || '').toLowerCase().replace(/\s+/g, '-'),
    name: item.name || '',
    link: item.url || '',
    icon: mediaUrl(item.icon),
  }), { section: 'where_to_buy' });
}
