/** Internal administration of partners (docs/partners/management.md): its page, in the web build only. */
export const partnerAdmin = () => ({
  name: 'partner-admin',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/intern/partner', entrypoint: './src/admin/partner.astro' }),
  },
});
