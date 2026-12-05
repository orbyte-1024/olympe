import { CTASection } from "@/components/homie-template/cta-section";
import { FAQSection } from "@/components/homie-template/faq-section";
import { FeaturesSection } from "@/components/homie-template/features-section";
import { Footer } from "@/components/homie-template/footer";
import { Header } from "@/components/homie-template/header";
import { HeroSection } from "@/components/homie-template/hero-section";
import { InclusionVerdictSection } from "@/components/homie-template/inclusion-verdict-section";
import { InclusionSection } from "@/components/homie-template/inclusion-section";
import { ServicesSection } from "@/components/homie-template/services-section";
import { TestimonialsSection } from "@/components/homie-template/testimonials-section";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <HeroSection />
      <InclusionVerdictSection />
      <ServicesSection />
      <FeaturesSection />
      <CTASection />
      <InclusionSection />
      <TestimonialsSection />
      <FAQSection />
      <Footer />
    </main>
  );
}
