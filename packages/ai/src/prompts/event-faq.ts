export type FaqEntry = {
  /** Stable kebab-case identifier. */
  id: string;
  topic: string;
  /** One or two short, factual sentences in English. The model answers in the user's language. */
  answer: string;
};

/**
 * Event knowledge base injected into the companion prompt as trusted context.
 * Keep entries factual, short, and free of personal data (no names of individuals, emails or phone numbers).
 */
export const EVENT_FAQ: readonly FaqEntry[] = [
  {
    id: "event-theme",
    topic: "Event theme",
    answer:
      'The hackathon theme is "Inclusion Through Digital" ("Inclusion à travers le digital"). It takes place in Antananarivo, Madagascar.',
  },
  {
    id: "event-goal",
    topic: "Goal",
    answer:
      "The goal is to build digital tools that remove barriers for people with visual, hearing, motor or cognitive disabilities, and for people with a weak internet connection.",
  },
  {
    id: "organizers",
    topic: "Organizers",
    answer: "The event is organized by Red Shalk Inclusion, JCI Antananarivo and In Charge Madagascar.",
  },
  {
    id: "values",
    topic: "Values",
    answer: "The four values of the event are Inclusion, Innovation, Collaboration and Creativity.",
  },
  {
    id: "accessibility-support",
    topic: "Accessibility support",
    answer:
      "The app offers reading comfort settings, reading aloud, plain-language simplification, translation between French, Malagasy and English, and descriptions of images.",
  },
];

/** Renders entries as a compact bullet list for a system prompt. */
export function formatEventFaq(entries: readonly FaqEntry[] = EVENT_FAQ): string {
  return entries.map((entry) => `- ${entry.topic}: ${entry.answer}`).join("\n");
}
