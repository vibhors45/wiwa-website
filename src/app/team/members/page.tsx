import type { Metadata } from 'next';
import SubTeamPage from '@/components/SubTeamPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Club Members | WIWA – We Interact With Audience',
  description: 'Every active member of WIWA, the anchoring and public-speaking club of SRMCEM. Search by name, role or department.',
};

export default function Page() {
  return (
    <SubTeamPage
      categories={['leadership', 'head', 'coordinator', 'member']}
      title="Club Members"
      tag="Everyone in WIWA"
      blurb="Every active member of the club in one place. Search by name, role or department."
      noun="members"
      layout="list"
      searchable
      empty="Members will be published here soon."
    />
  );
}
