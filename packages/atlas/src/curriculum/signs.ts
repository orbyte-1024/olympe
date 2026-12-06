import type { SignItem } from "@olympe/contracts";
import { malagasySignItems } from "./malagasy-wikisigns";

/** Undetermined until the demo sign language has been selected. */
export const DEMO_SIGN_LANGUAGE = "und" as const;

const ALPHABET_LETTERS = [
  { letter: "A", french: "Lettre A", malagasy: "Litera A" },
  { letter: "B", french: "Lettre B", malagasy: "Litera B" },
  { letter: "C", french: "Lettre C", malagasy: "Litera C" },
] as const;

const alphabetPlaceholderSigns: SignItem[] = ALPHABET_LETTERS.map(
  ({ letter, french, malagasy }) => {
    const name = {
      en: `Letter ${letter}`,
      fr: french,
      mg: malagasy,
    };
    const pendingDescription = {
      en: `The handshape for letter ${letter} has not been selected or reviewed. This placeholder is not a signing instruction.`,
      fr: `La configuration manuelle de la lettre ${letter} reste à définir et à faire valider. Ce placeholder n'est pas une instruction de signe.`,
      mg: `Mbola tsy voafaritra sy nodinihina ny endriky ny tanana ho an'ny litera ${letter}. Tsy toromarika amin'ny tenin'ny tanana ity santionany ity.`,
    };

    return {
      id: `sign-letter-${letter.toLowerCase()}`,
      slug: `letter-${letter.toLowerCase()}`,
      category: "alphabet",
      signLanguage: DEMO_SIGN_LANGUAGE,
      movementType: "static",
      difficulty: 1,
      translations: name,
      gestureDescription: pendingDescription,
      media: {
        kind: "image",
        src: `/media/atlas/placeholder/letter-${letter.toLowerCase()}.png`,
        alt: pendingDescription,
        captions: pendingDescription,
        placeholder: true,
        loop: false,
        slowMotionAvailable: false,
      },
      validatedBySigner: false,
      status: "draft",
    };
  },
);

/**
 * Seed signs for the Atlas curriculum.
 *
 * Every entry is DRAFT content: `validatedBySigner` is false and `status` is
 * "draft". Thirteen of them reuse the real Wikisigns video of the matching
 * word; the others keep a placeholder until the word is mapped. Nothing here
 * claims a signer validation.
 *
 * Gesture descriptions are written for screen readers and for learners who
 * cannot see the media. They are not a substitute for a signer review.
 */
const draftSeedSigns: SignItem[] = [
  {
    id: "sign-hello",
    slug: "hello",
    category: "greetings",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Hello", fr: "Bonjour", mg: "Manahoana" },
    gestureDescription: {
      en: "Raise the open hand to shoulder height, palm facing forward, and sweep it once from left to right while smiling.",
      fr: "Lève la main ouverte à la hauteur de l'épaule, paume vers l'avant, et fais-la balayer une fois de gauche à droite en souriant.",
      mg: "Mamela ny tanana misokatra hatramin'ny haon'ny tongotra, ny tariby mitondra, ary akao iray manaraka ny lanjana miaraka amin'ny fivavahana soa.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/hello-primary.mp4",
      alt: {
        en: "A person raising an open hand and waving it once to the side.",
        fr: "Une personne lève la main ouverte et la fait balayer une fois sur le côté.",
        mg: "Misy olona mamela ny tanana misokatra ary akao iray manaraka ny tanana.",
      },
      captions: {
        en: "The hand stays at shoulder height and moves in one slow arc.",
        fr: "La main reste à hauteur d'épaule et décrit un arc lent.",
        mg: "Ny tanana mijanona amin'ny haon'ny tongotra ary mody am-ringana lany.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
      secondAngle: {
        kind: "video",
        src: "/media/atlas/placeholder/hello-secondary.mp4",
      },
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-thank-you",
    slug: "thank-you",
    category: "greetings",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Thank you", fr: "Merci", mg: "Misaotra" },
    gestureDescription: {
      en: "Touch the fingertips of the flat hand to the chin, then move the hand forward and slightly down toward the person you thank.",
      fr: "Touche du bout des doigts la main à plat le menton, puis avance la main vers la personne remerciée en descendant légèrement.",
      mg: "Tapaho ny tapa-tanana amin'ny tandroka, dia alefa ny tanana mankany eo ho eo amin'ny olona hoaina.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/thank-you-primary.mp4",
      alt: {
        en: "A person touching their chin with flat fingertips and moving the hand forward.",
        fr: "Une personne touche son menton du bout des doigts puis avance la main.",
        mg: "Misy olona mitetika ny tandroka amin'ny tapa-tanana dia alefa ny tanana aloha.",
      },
      captions: {
        en: "The hand leaves the chin and travels forward in one smooth move.",
        fr: "La main quitte le menton et avance d'un mouvement régulier.",
        mg: "Ny tanana miala amin'ny tandroka ary alefa aloha amin'ny fomba tsy misy tapaka.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-goodbye",
    slug: "goodbye",
    category: "greetings",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Goodbye", fr: "Au revoir", mg: "Veloma" },
    gestureDescription: {
      en: "Hold the open hand up with the palm forward and swing it twice from the wrist, keeping the arm still.",
      fr: "Tends la main ouverte paume vers l'avant et fais-la osciller deux fois depuis le poignet, le bras restant immobile.",
      mg: "Asehoy ny tanana misokatra tariby mitondra ary kohaka roa avy any amin'ny vatan-tanana, ny tanana koa mijanona.",
    },
    media: {
      kind: "gif",
      src: "/media/atlas/placeholder/goodbye-primary.gif",
      alt: {
        en: "An open hand swinging twice from the wrist.",
        fr: "Une main ouverte qui oscille deux fois depuis le poignet.",
        mg: "Ny tanana misokatra kohaka roa avy any amin'ny vatan-tanana.",
      },
      captions: {
        en: "Only the wrist moves; the forearm stays in place.",
        fr: "Seul le poignet bouge ; l'avant-bras reste en place.",
        mg: "Ny vatan-tanana ihany no miova; ny tanana ambanin'ny tanana mijanona.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: false,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-please",
    slug: "please",
    category: "greetings",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Please", fr: "S'il vous plaît", mg: "Azafady" },
    gestureDescription: {
      en: "Place the flat hand on the chest, palm in, and slide it in a small clockwise circle over the heart.",
      fr: "Pose la main à plat sur la poitrine, paume vers le corps, et fais-la glisser en petit cercle au-dessus du cœur.",
      mg: "Tapiro ny tanana tsy misy rindrina eo amin'ny tenda, ny tariby mitondra, ary akao ringana kely eo amin'ny fo.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/please-primary.mp4",
      alt: {
        en: "A flat hand resting on the chest over the heart.",
        fr: "Une main à plat posée sur la poitrine au-dessus du cœur.",
        mg: "Ny tanana tsy misy rindrina apetraka eo amin'ny tenda ao anatin'ny fo.",
      },
      captions: {
        en: "Fingers together, thumb alongside, hand flat against the chest.",
        fr: "Doigts serrés, pouce à côté, main à plat contre la poitrine.",
        mg: "Ny ramanin-tanana miangona, ny rambony akaiky, ny tanana tsy misy rindrina eo amin'ny tenda.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-sorry",
    slug: "sorry",
    category: "greetings",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Sorry", fr: "Pardon", mg: "Mila miala tsiny" },
    gestureDescription: {
      en: "Make a fist with the thumb resting on the front of the fingers, then rub it in a small circle over the chest with an apologetic face.",
      fr: "Ferme le poing, le pouce posé sur l'avant des doigts, et fais-le tourner en petit cercle sur la poitrine avec un air désolé.",
      mg: "Atao poing ny tanana, ny rambony apetraka eo aloha ny ramanin-tanana, ary akao ringana kely eo amin'ny tenda miaraka amin'ny endrika mila miala tsiny.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/sorry-primary.mp4",
      alt: {
        en: "A closed fist moving in a small circle over the chest.",
        fr: "Un poing fermé qui tourne en petit cercle sur la poitrine.",
        mg: "Ny poing voatohy akao ringana kely eo amin'ny tenda.",
      },
      captions: {
        en: "The expression stays soft and the circle is slow.",
        fr: "L'expression reste douce et le cercle est lent.",
        mg: "Ny endrika mijanona malefaka ary lany ny ringana.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-water",
    slug: "water",
    category: "daily-life",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Water", fr: "Eau", mg: "Rano" },
    gestureDescription: {
      en: "Hold the hand flat with fingers together and tap the index finger twice against the chin.",
      fr: "Main à plat, doigts serrés, et tape deux fois l'index contre le menton.",
      mg: "Tana-tsy misy rindrina, ny ramanin-tanana miangona, ary kapihana roa ny rakin-kinga eo amin'ny tandroka.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/water-primary.mp4",
      alt: {
        en: "An index finger tapping the chin twice.",
        fr: "Un index qui tape deux fois sur le menton.",
        mg: "Ny rakin-kinga kapihana roa eo amin'ny tandroka.",
      },
      captions: {
        en: "The other fingers stay folded into the palm.",
        fr: "Les autres doigts restent repliés dans la paume.",
        mg: "Ny ramanin-tanana hafa mijanona voahodidina ao anaty tanana.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-food",
    slug: "food",
    category: "daily-life",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Food", fr: "Nourriture", mg: "Sakafo" },
    gestureDescription: {
      en: "Bring the fingertips of the flat hand together toward the mouth, as if placing a small piece of food between the lips, and repeat twice.",
      fr: "Rapproche les bouts des doigts de la main à plat vers la bouche, comme si on posait un morceau de nourriture entre les lèvres, et répète deux fois.",
      mg: "Ampifanariny ny tapa-tanana mankany am-bava, toy ny asiana sakafo kely eo amin'ny vatan-panananana, ary averina roa.",
    },
    media: {
      kind: "gif",
      src: "/media/atlas/placeholder/food-primary.gif",
      alt: {
        en: "Fingertips gathering toward the mouth twice.",
        fr: "Les bouts des doigts se rapprochent de la bouche deux fois.",
        mg: "Ny tapa-tanana ampifanarina mankany am-bava roa.",
      },
      captions: {
        en: "The hand moves from the chest to the mouth and back.",
        fr: "La main va de la poitrine à la bouche puis revient.",
        mg: "Ny tanana alefa avy any amin'ny tenda mankany am-bava ary hiverina.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: false,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-family",
    slug: "family",
    category: "daily-life",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Family", fr: "Famille", mg: "Fianakaviana" },
    gestureDescription: {
      en: "Form a circle with the index finger and thumb of each hand, then bring the two circles together in front of the chest and move them once in a horizontal circle.",
      fr: "Fais un cercle avec l'index et le pouce de chaque main, puis rapproche les deux cercles devant la poitrine et fais-les tourner une fois dans un cercle horizontal.",
      mg: "Atao kila ny rakin-kinga sy ny rambon-tanana roa, dia apetahao eo aloha ny tenda ny ireo kila roa ary akao iray manodidina amin'ny kila mitsangana.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/family-primary.mp4",
      alt: {
        en: "Two finger circles joining in front of the chest.",
        fr: "Deux cercles de doigts qui se rejoignent devant la poitrine.",
        mg: "Ny kila roa ampifanarina eo alohana ny tenda.",
      },
      captions: {
        en: "Both hands keep the circle shape while they move together.",
        fr: "Les deux mains gardent la forme de cercle en bougeant ensemble.",
        mg: "Ny tanana roa manarona ny endrika kila mandritra ny fihetsika miaraka.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
      secondAngle: {
        kind: "video",
        src: "/media/atlas/placeholder/family-secondary.mp4",
      },
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-friend",
    slug: "friend",
    category: "daily-life",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Close one", fr: "Un proche", mg: "Havana" },
    gestureDescription: {
      en: "Hook the two index fingers together, first one over the other, then swap which finger sits on top without letting go.",
      fr: "Croche les deux index l'un dans l'autre, d'abord l'un sur l'autre, puis inverse quel doigt est au dessus sans lâcher.",
      mg: "Ahatrao ny rakin-kinga roa miangona, dia ovao izay iray ambony amin'ny hafa tsy manary.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/friend-primary.mp4",
      alt: {
        en: "Two index fingers hooked together.",
        fr: "Deux index crochés l'un dans l'autre.",
        mg: "Ny rakin-kinga roa ahatrao miangona.",
      },
      captions: {
        en: "The remaining fingers stay closed into a fist.",
        fr: "Les autres doigts restent fermés en poing.",
        mg: "Ny ramanin-tanana hafa voatohy ho poing.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-home",
    slug: "home",
    category: "daily-life",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 1,
    translations: { en: "Home", fr: "Maison", mg: "Trano" },
    gestureDescription: {
      en: "Touch the fingertips of one flat hand to the fingertips of the other to form a roof shape, then tap the roof twice.",
      fr: "Touche les bouts des doigts d'une main à plat contre ceux de l'autre pour former un toit, puis tape deux fois sur le toit.",
      mg: "Tapaho ny tapa-tanana roa mifanentraka mba hahatonga endrika trano, dia kapihana roa ny trano.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/home-primary.mp4",
      alt: {
        en: "Two flat hands meeting at the fingertips to form a roof.",
        fr: "Deux mains à plat qui se rejoignent du bout des doigts pour former un toit.",
        mg: "Ny tanana roa tsy misy rindrina mifanentraka amin'ny tapa-tanana mba hahatonga endrika trano.",
      },
      captions: {
        en: "The hands form a triangle above the head level.",
        fr: "Les mains forment un triangle au dessus de la tête.",
        mg: "Ny tanana manao tetrahedrana ambony ambonin'ny loha.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-help",
    slug: "help",
    category: "emergencies",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Help", fr: "Aide", mg: "Manampy" },
    gestureDescription: {
      en: "Rest the flat hand palm up, place the closed fist of the other hand on it, then lift both hands together toward the person you ask.",
      fr: "Pose la main à plat paume vers le haut, place l'autre poing fermé dessus, puis lève les deux mains ensemble vers la personne que l'on interpelle.",
      mg: "Tapiro ny tanana tsy misy rindrina tariby mitondra, apetraky ny poing hafa eo anilany, dia akao amboniny ny tanana roa miaraka.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/help-primary.mp4",
      alt: {
        en: "A fist resting on an open palm, both lifting together.",
        fr: "Un poing posé sur une paume ouverte, les deux levés ensemble.",
        mg: "Ny poing apetraka eo ambanin'ny tanana misokatra, akao amboniny roa.",
      },
      captions: {
        en: "The movement is upward and repeats twice.",
        fr: "Le mouvement est vers le haut et se répète deux fois.",
        mg: "Ny fihetsika mankany ambony ary averina roa.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-danger",
    slug: "danger",
    category: "emergencies",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 3,
    translations: { en: "Danger", fr: "Danger", mg: "Loza" },
    gestureDescription: {
      en: "Extend the index finger and move it side to side in a sharp arc in front of the chest while keeping a serious face.",
      fr: "Tends l'index et fais-le osciller d'un arc net devant la poitrine en gardant un air sérieux.",
      mg: "Asehony ny rakin-kinga ary akao eo amin'ny lanjana iray eo alohana ny tenda amin'ny endrika mahatsiaro.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/danger-primary.mp4",
      alt: {
        en: "An index finger sweeping side to side in front of the chest.",
        fr: "Un index qui oscille devant la poitrine.",
        mg: "Ny rakin-kinga mody eo amin'ny lanjana eo alohana ny tenda.",
      },
      captions: {
        en: "The elbow stays close to the body; only the forearm swings.",
        fr: "Le coude reste près du corps ; seul l'avant-bras bouge.",
        mg: "Ny kibon'ny tanana mijanona akaikin'ny vatana; ny tanana ambanin'ny tanana ihany no miova.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-doctor",
    slug: "doctor",
    category: "emergencies",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 2,
    translations: { en: "Doctor", fr: "Médecin", mg: "Dokotera" },
    gestureDescription: {
      en: "Extend the middle finger of one hand and tap its tip twice on the inside of the opposite wrist, where a pulse is felt.",
      fr: "Tends le majeur d'une main et tape deux fois son bout sur l'intérieur du poignet opposé, là où l'on sent le pouls.",
      mg: "Asehony ny rakin-tanana fototra ary kapihana roa eo amin'ny vatan-tanana hafa, eo amin'ny toerana misy ny famonjy.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/doctor-primary.mp4",
      alt: {
        en: "A middle finger tapping twice on the inside of the wrist.",
        fr: "Un majeur qui tape deux fois sur l'intérieur du poignet.",
        mg: "Ny rakin-tanana fototra kapihana roa eo amin'ny vatan-tanana.",
      },
      captions: {
        en: "The hand stays relaxed; only the middle finger moves.",
        fr: "La main reste détendue ; seul le majeur bouge.",
        mg: "Ny tanana mijanona malefaka; ny rakin-tanana fototra ihany no miova.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-hospital",
    slug: "hospital",
    category: "emergencies",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 3,
    translations: { en: "Hospital", fr: "Hôpital", mg: "Hopitaly" },
    gestureDescription: {
      en: "Place the flat hand palm down on the upper arm, then slide it down along the arm twice as if tracing a sleeve.",
      fr: "Pose la main à plat paume vers le bas sur le bras supérieur, puis fais-la glisser le long du bras deux fois comme si on traçait une manche.",
      mg: "Tapiro ny tanana tsy misy rindrina tariby mitondra eo amin'ny tanana ambony, dia alefa midina manaraka ny tanana roa toy ny famakiana akanjo.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/hospital-primary.mp4",
      alt: {
        en: "A flat palm resting on the upper arm.",
        fr: "Une paume à plat posée sur le bras supérieur.",
        mg: "Ny tanana tsy misy rindrina apetraka eo amin'ny tanana ambony.",
      },
      captions: {
        en: "The fingers point toward the shoulder at the start.",
        fr: "Les doigts pointent vers l'épaule au départ.",
        mg: "Ny ramanin-tanana mitondra mankany am-bongotra amin'ny fanombohana.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
      secondAngle: {
        kind: "video",
        src: "/media/atlas/placeholder/hospital-secondary.mp4",
      },
    },
    validatedBySigner: false,
    status: "draft",
  },
  {
    id: "sign-ambulance",
    slug: "ambulance",
    category: "emergencies",
    signLanguage: DEMO_SIGN_LANGUAGE,
    movementType: "dynamic",
    difficulty: 3,
    translations: { en: "Ambulance", fr: "Ambulance", mg: "Ambiolansa" },
    gestureDescription: {
      en: "Hold both open hands out with palms facing each other and move them forward together in short steps, as if pushing a stretcher.",
      fr: "Tends les deux mains ouvertes paumes l'une vers l'autre et fais-les avancer ensemble par petits pas, comme si on poussait un brancard.",
      mg: "Asehoy ny tanana roa misokatra ny tariby mifanohy ary alefa aloha miaraka amin'ny dingana kely, toy ny fandroahana sandry.",
    },
    media: {
      kind: "video",
      src: "/media/atlas/placeholder/ambulance-primary.mp4",
      alt: {
        en: "Two open hands moving forward together in short steps.",
        fr: "Deux mains ouvertes qui avancent ensemble par petits pas.",
        mg: "Ny tanana roa misokatra alefa aloha miaraka amin'ny dingana kely.",
      },
      captions: {
        en: "The hands stay parallel and the movement is even.",
        fr: "Les mains restent parallèles et le mouvement est régulier.",
        mg: "Ny tanana miangona ary mitovy ny fihetsika.",
      },
      placeholder: true,
      loop: true,
      slowMotionAvailable: true,
      secondAngle: {
        kind: "video",
        src: "/media/atlas/placeholder/ambulance-secondary.mp4",
      },
    },
    validatedBySigner: false,
    status: "draft",
  },
  ...alphabetPlaceholderSigns,
];

/** Real Wikisigns demonstrations, keyed by Malagasy word. */
const wikisignsByWord = new Map(
  malagasySignItems.map((item) => [item.translations.mg.toLowerCase(), item]),
);

/**
 * Seed signs with the real demonstration video wherever the dictionary holds
 * the exact Malagasy word. The other seed words keep their placeholder.
 */
export const seedSigns: SignItem[] = draftSeedSigns.map((sign) => {
  const video = wikisignsByWord.get(sign.translations.mg.toLowerCase());
  if (video === undefined || video.media.placeholder) {
    return sign;
  }
  return {
    ...sign,
    signLanguage: video.signLanguage,
    movementType: video.movementType,
    gestureDescription: video.translations,
    media: video.media,
  };
});
