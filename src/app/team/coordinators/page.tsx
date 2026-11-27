import type { Metadata } from 'next';
import SubTeamPage from '@/components/SubTeamPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Coordinators | WIWA – We Interact With Audience',
  description: 'The coordinators who keep WIWA, the anchoring and public-speaking club of SRMCEM, running.',
};

export default function Page() {
  return (
    <SubTeamPage
      categories={['coordinator']}
      title="Our Coordinators"
      tag="Coordinators"
      blurb="The people who keep every event, rehearsal and workshop running smoothly."
      noun="coordinators"
      layout="cards"
      searchable={false}
      empty="Coordinators will be published here soon."
    />
  );
}
