import { HeroSection } from '../components/HeroSection';
import { CoursesSection } from '../components/CoursesSection';
import { ReasonCertificateSection } from '../components/ReasonCertificateSection';
import { PricingSection } from '../components/PricingSection';
import { LabelSection } from '../components/LabelSection';
import { Footer } from '../components/Footer';
import { ServiceGateway } from '../components/ServiceGateway';
import { DocumentTitle } from '../components/DocumentTitle';
export function HomePage() {
  return (
    <>
      <DocumentTitle
        title="Lukulu Recordings — Music. Education. Technology."
        description="Lukulu Recordings unites a South African Record Label, practical music production Academy, and digital Store in one connected platform."
      />
      <HeroSection />
      <ServiceGateway />
      <CoursesSection />
      <ReasonCertificateSection />
      <PricingSection />
      <LabelSection />
      <Footer />
    </>);

}
