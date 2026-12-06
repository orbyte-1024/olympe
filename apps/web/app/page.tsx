import { CTASection } from "@/components/homie-template/cta-section";
import { Footer } from "@/components/homie-template/footer";
import { Header } from "@/components/homie-template/header";
import { HeroSection } from "@/components/homie-template/hero-section";
import { InclusionVerdictSection } from "@/components/homie-template/inclusion-verdict-section";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <HeroSection />
      <InclusionVerdictSection />
      <CTASection />
      <Footer />
    </main>
  );
}
