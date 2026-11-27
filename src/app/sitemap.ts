import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/mail';
export default function sitemap(): MetadataRoute.Sitemap {
  const u = siteUrl();
  return [{ url: u + '/', changeFrequency: 'weekly', priority: 1 }, { url: u + '/team', changeFrequency: 'weekly', priority: 0.6 }];
}
