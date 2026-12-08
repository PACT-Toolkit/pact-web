export const DOCUMENT_LABELS: Record<string, string> = {
  terms_of_service: 'Terms of Service',
  privacy_policy: 'Privacy Policy',
  marketing_email: 'Marketing email opt-in',
};

export const titleCase = (slug: string): string =>
  slug
    .split('_')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join(' ');

export const ERASURE_CONFIRM = 'DELETE MY ACCOUNT';

export const makeExportFilename = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');

  return `pact-account-export-${yyyy}-${mm}-${dd}.json`;
};

export type ToggleKey = 'marketing_email' | 'product_email';

export type ToggleConfig = {
  field: 'marketingEmail' | 'productEmail';
  mask: ToggleKey;
  title: string;
  description: string;
};

export const TOGGLES: ToggleConfig[] = [
  {
    field: 'marketingEmail',
    mask: 'marketing_email',
    title: 'Marketing emails',
    description:
      'Product launches, customer stories, and the occasional promo. Off by default. Disabling here also revokes your stored marketing consent.',
  },
  {
    field: 'productEmail',
    mask: 'product_email',
    title: 'Product update emails',
    description:
      'Changelog entries and breaking-change notices. Recommended for active users.',
  },
];
