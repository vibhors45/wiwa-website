import './globals.css';
import { siteUrl } from '@/lib/mail';
export const metadata = { metadataBase: new URL(siteUrl()), title: 'WIWA – We Interact With Audience | SRMCEM', description: 'Official anchoring and public-speaking club of SRMCEM, Lucknow.' };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
