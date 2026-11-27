'use client';
import { usePathname } from 'next/navigation';

const GROUPS: { label: string; items: { href: string; label: string; icon: string }[] }[] = [
  { label: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: '▦' }] },
  { label: 'People', items: [{ href: '/admin/team', label: 'Team', icon: '☺' }, { href: '/admin/former', label: 'Former leaders', icon: '★' }] },
  { label: 'Content', items: [
    { href: '/admin/events', label: 'Events', icon: '✦' }, { href: '/admin/gallery', label: 'Gallery', icon: '▣' },
    { href: '/admin/hall-of-fame', label: 'Hall of Fame', icon: '♛' }, { href: '/admin/journey', label: 'Journey', icon: '➜' } ] },
  { label: 'Recruitment', items: [{ href: '/admin/recruitment', label: 'Recruitment', icon: '✎' }, { href: '/admin/enquiries', label: 'Enquiries', icon: '✉' }] },
  { label: 'Settings', items: [
    { href: '/admin/settings', label: 'Contact details', icon: '☎' }, { href: '/admin/users', label: 'Admins', icon: '⚑' }, { href: '/admin/account', label: 'Account', icon: '⚙' } ] },
];

export default function AdminNav() {
  const path = usePathname() ?? '';
  const on = (h: string) => (h === '/admin' ? path === '/admin' : path === h || path.startsWith(h + '/'));
  return <>
    {GROUPS.map((g) => <div key={g.label} style={{ display: 'contents' }}>
      <div className="adm-grp">{g.label}</div>
      {g.items.map((i) => <a key={i.href} href={i.href} className="adm-link" aria-current={on(i.href) ? 'page' : undefined}><i>{i.icon}</i>{i.label}</a>)}
    </div>)}
    <div className="adm-grp">Site</div>
    <a href="/" target="_blank" rel="noopener" className="adm-link"><i>↗</i>View site</a>
  </>;
}
