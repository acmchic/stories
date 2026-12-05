export const SITE = {
  name: 'Velvet Tales',
  tagline: 'Family drama stories, one part at a time.',
  // Shown on Contact / Privacy / Terms. Set PUBLIC_CONTACT_EMAIL in blog/.env (deploy.sh refuses to deploy without it).
  contactEmail: import.meta.env.PUBLIC_CONTACT_EMAIL || 'contact@example.com',
  // Date the legal pages were last reviewed. Update when you change them.
  legalUpdated: 'December 6, 2026',
  // AdSense: put your publisher id here (ca-pub-XXXXXXXXXXXXXXXX) or set PUBLIC_ADSENSE_CLIENT.
  // Leave empty to show grey "ad space" placeholders while developing.
  adsenseClient: import.meta.env.PUBLIC_ADSENSE_CLIENT || '',
  adsenseSlot: import.meta.env.PUBLIC_ADSENSE_SLOT || '',
};
