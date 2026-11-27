import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/mail';
export default function sitemap(): MetadataRoute.Sitemap {
  const u = siteUrl();
  return [{ url: u + '/', changeFrequency: 'weekly', priority: 1 }, { url: u + '/team', changeFrequency: 'weekly', priority: 0.6 },
    { url: u + '/team/coordinators', changeFrequency: 'weekly', priority: 0.5 }, { url: u + '/team/members', changeFrequency: 'weekly', priority: 0.5 }, { url: u + '/team/former', changeFrequency: 'weekly', priority: 0.5 }];
}
