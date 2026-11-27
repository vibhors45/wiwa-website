import type { Metadata } from 'next';
import SubTeamPage from '@/components/SubTeamPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Former Leaders | WIWA – We Interact With Audience',
  description: 'The former heads and office bearers who built WIWA, the anchoring and public-speaking club of SRMCEM.',
};

export default function Page() {
  return (
    <SubTeamPage
      categories={['veteran']}
      title="Former Leaders"
      tag="Former heads and office bearers"
      blurb="The people who led WIWA before us and built the stage we stand on today."
      noun="former leaders"
      layout="cards"
      searchable={false}
      empty="Former leaders will be published here soon."
      includeArchived
    />
  );
}
