import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = [
  {
    question: "Faut-il créer un compte pour utiliser Olympe ?",
    answer: "Non. Vous pouvez tout utiliser en mode invité. Un compte sert seulement à retrouver vos réglages sur un autre appareil.",
  },
  {
    question: "Qui a conçu Olympe ?",
    answer: "Une équipe du hackathon « Inclusion à travers le digital » à Antananarivo, organisé par Red Shalk Inclusion, JCI Antananarivo et In Charge Madagascar.",
  },
  {
    question: "Quelles langues sont disponibles ?",
    answer: "Le français, le malgache et l’anglais. Vous changez de langue depuis le menu ou en le demandant à l’assistant.",
  },
  {
    question: "L’application fonctionne-t-elle sans internet ?",
    answer: "Oui pour l’essentiel. Une fois ouverte une première fois, la web app garde ses pages principales hors ligne, et l’application Android sait exécuter les commandes de base sans réseau.",
  },
  {
    question: "Que deviennent mes réglages et mes données ?",
    answer: "Vos préférences de lecture restent sur votre appareil. Rien ne décrit votre santé ou votre handicap, et aucune de ces informations n’est envoyée à l’assistant.",
  },
  {
    question: "Comment installer l’application sur Android ?",
    answer: "Scannez le QR code de la page d’installation avec l’appareil photo de votre téléphone, puis ouvrez le fichier APK téléchargé.",
  },
]

export function FAQSection() {
  return (
    <section id="faq" className="py-32 px-6 pb-80">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">Questions fréquentes</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Ce qu’il faut savoir avant d’ouvrir Olympe pour la première fois.
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3 py-0 my-0">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="bg-card border border-border rounded-xl px-6 data-[state=open]:border-brand"
            >
              <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline py-5">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-5 leading-relaxed text-sm">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
