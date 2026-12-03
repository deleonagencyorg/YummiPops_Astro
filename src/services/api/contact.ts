// src/services/api/contact.ts
import { cmsClient } from './client';
import { withSiteFilter } from './config';
import { TtlCache } from './runtime';

interface ContactFormField {
  label: string;
  placeholder: string;
}

interface ContactOffice {
  tab: string;
  name: string;
  address: string;
  phones: string[];
  mapEmbed: string;
}

export interface LegacyContact {
  title: string;
  subtitle: string;
  subtitleTwo: string;
  description: string;
  form: {
    title: string;
    contactReason: { label: string };
    fullName: ContactFormField;
    email: ContactFormField;
    phone: ContactFormField;
    message: ContactFormField;
    submit: string;
  };
  offices: {
    title: string;
    locations: Record<string, ContactOffice>;
  };
}

interface CmsFormField {
  label?: string;
  placeholder?: string;
}

interface CmsOffice {
  countryCode?: string;
  tab?: string;
  name?: string;
  address?: string;
  phones?: string[];
  mapEmbed?: string;
  order?: number;
}

interface CmsContactConfig {
  title?: string;
  subtitle?: string;
  subtitleTwo?: string;
  description?: string;
  form?: {
    title?: string;
    contactReason?: CmsFormField;
    fullName?: CmsFormField;
    email?: CmsFormField;
    phone?: CmsFormField;
    message?: CmsFormField;
    submit?: string;
  };
  offices?: {
    title?: string;
    locations?: CmsOffice[];
  };
}

interface ContactListResponse {
  data: CmsContactConfig[];
}

function text(value?: string): string {
  return value?.trim() || '';
}

function mapField(field?: CmsFormField): ContactFormField {
  return {
    label: text(field?.label),
    placeholder: text(field?.placeholder),
  };
}

function mapOffices(locations?: CmsOffice[]): Record<string, ContactOffice> {
  const offices: Record<string, ContactOffice> = {};
  for (const office of [...(locations ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    const countryCode = text(office.countryCode);
    if (!countryCode) continue;
    offices[countryCode] = {
      tab: text(office.tab) || countryCode,
      name: text(office.name),
      address: text(office.address),
      phones: (office.phones ?? []).map(text).filter(Boolean),
      mapEmbed: text(office.mapEmbed),
    };
  }
  return offices;
}

function mapContact(config: CmsContactConfig): LegacyContact {
  const form = config.form;
  return {
    title: text(config.title),
    subtitle: text(config.subtitle),
    subtitleTwo: text(config.subtitleTwo),
    description: text(config.description),
    form: {
      title: text(form?.title),
      contactReason: { label: text(form?.contactReason?.label) },
      fullName: mapField(form?.fullName),
      email: mapField(form?.email),
      phone: mapField(form?.phone),
      message: mapField(form?.message),
      submit: text(form?.submit),
    },
    offices: {
      title: text(config.offices?.title),
      locations: mapOffices(config.offices?.locations),
    },
  };
}

const legacyContactByLocale = new TtlCache<string, Promise<LegacyContact | null>>();

async function loadLegacyContact(locale: string): Promise<LegacyContact | null> {
  try {
    const response = await cmsClient.get<ContactListResponse>(
      'v1/contact',
      withSiteFilter({
        page: 1,
        pageSize: 20,
        languageCode: locale,
      })
    );
    const config = response.data?.[0];
    if (!config) return null;
    return mapContact(config);
  } catch (error) {
    legacyContactByLocale.delete(locale);
    console.error('[CMS] Error al obtener contacto:', error);
    return null;
  }
}

export function getLegacyContact(locale: string = 'es'): Promise<LegacyContact | null> {
  const cached = legacyContactByLocale.get(locale);
  if (cached) return cached;
  const request = loadLegacyContact(locale);
  legacyContactByLocale.set(locale, request);
  return request;
}
