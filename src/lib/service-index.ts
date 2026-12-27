export const services = [
  {
    slug: 'product-cgi',
    ru: '3D-реклама продукта',
    en: 'Product CGI',
    projects: ['parfume-simulation', 'hoodi-cloth'],
  },
  {
    slug: 'led-visuals',
    ru: 'Графика для LED-экранов',
    en: 'LED screen visuals',
    projects: ['cosmos', 'thyname-animation'],
  },
  {
    slug: 'studio-support',
    ru: 'CG для продакшн-студий',
    en: 'CG support for studios',
    projects: ['hoodi-cloth', 'parfume-simulation'],
  },
] as const;

export type ServiceId = typeof services[number]['slug'];

export function serviceParams() {
  return services.map(({ slug }) => ({ slug }));
}
