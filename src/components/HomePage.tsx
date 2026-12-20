import ArtistHero from './ArtistHero';
import ArtistWork from './ArtistWork';
import { ArtistFaq, ArtistProfile, Expertise } from './ArtistProfile';
import ArtistContact from './ArtistContact';
import ArtistFooter from './ArtistFooter';

export default function HomePage() {
  return (
    <>
      <main>
        <ArtistHero />
        <ArtistWork />
        <Expertise />
        <ArtistProfile />
        <ArtistFaq />
        <ArtistContact />
      </main>
      <ArtistFooter />
    </>
  );
}
