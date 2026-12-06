# About the Application

## Overview

This project is an accessibility-first digital ecosystem built for the **"Inclusion Through Digital" ("Inclusion à travers le digital")** hackathon in Antananarivo, Madagascar. 

Designed as a modular, rapidly themeable platform, it removes digital barriers for people with visual, hearing, motor, or cognitive disabilities, as well as users operating in low-connectivity environments. The ecosystem spans a **Progressive Web App (PWA)**, a **native Android mobile application**, and a **browser extension**, all backed by a unified API and a resilient, multi-provider AI architecture.

---

## Core Pillars & Features

### 1. Theme-Ready 3D Landing Experience
- **Interactive 3D Corridor**: A profile-view, procedural 3D architectural corridor built with Three.js (React Three Fiber), GSAP ScrollTrigger, and Framer Motion.
- **Instant Re-theming**: Designed in clean grayscale with a configurable accent slot, allowing full visual customization (colors, branding, logos, and copy) in under 30 minutes.
- **Direct Access**: Ends with accessible, keyboard-navigable calls-to-action to launch the Web App or download the Android APK directly via a stable QR code (no GitHub account required).

### 2. Universal Accessibility & Reading Comfort
- **Reading Comfort Panel**: Real-time customization of font size (3 levels), contrast modes (standard, high-contrast, dark), dyslexia-friendly typography, and reduced-motion toggles—persisted across sessions and devices.
- **Multilingual Support (`fr`, `mg`, `en`)**: Full localization in French, Malagasy, and English via `next-intl`.
- **Voice Welcome & Synchronized Subtitles**: Pre-generated static ElevenLabs audio greetings (with automatic browser `speechSynthesis` fallback) paired with real-time synchronized captions.
- **Voice Dictation**: Hands-free text input powered by Whisper (cloud API on web, local `whisper.rn` on mobile) for users unable to type.
- **Browser Extension (Manifest V3)**: "Sous-titrage Olympe", a lightweight WXT extension that adds automatic subtitles to the videos of any website, with text size, contrast and readable font settings.

### 3. Resilient AI Accessibility Companion
- **Action-Oriented Assistant**: An embedded AI agent capable of controlling the interface directly via tool-calling (adjusting text size, toggling high contrast, switching languages, reading content aloud, simplifying complex text, translating between `fr`/`mg`/`en`, and answering event FAQs).
- **Multi-Provider Cloud Fallback & Key Rotation**: Automatic failover across **Groq**, **Google Gemini**, **OpenRouter**, and **NVIDIA NIM** with per-provider API key rotation to eliminate rate-limit (`429`) downtime.
- **Embedded On-Device Mobile AI**: A three-tier mobile intelligence system combining instant local rule matching, an optional Wi-Fi-downloaded small GGUF model (`llama.rn`) for offline commands, and cloud escalation for complex queries.
- **Privacy-First Personalization**: Optional, non-clinical accessibility preferences (vision, hearing, motor, reading) stored locally by default and translated into abstract behavioral instructions for the AI—never exposing raw personal or health data.

### 4. "Atlas" — Interactive Sign Language Learning Module
- **Gamified Curriculum**: A Duolingo-inspired learning path covering sign language fundamentals (alphabet, greetings, emergencies, and daily communication) with structured levels, XP, and daily streaks.
- **Interactive Lesson Player**: Accessible visual cards, motion demonstrations, and multiple-choice quizzes available on both Web and Mobile.
- **Real-Time Gesture Feedback**: Camera-based sign practice providing live visual validation as users reproduce signs.
- **Offline Lesson Caching**: Local storage of lesson media and progress so users can practice without an active internet connection.

### 5. Low-Connectivity Resilience & Security
- **Offline-First & Adaptive Lite Mode**: Network telemetry automatically detects slow or offline states, switching animations to a lightweight mode and serving cached PWA/mobile assets seamlessly.
- **Flexible, Inclusive Authentication**: Powered by Better Auth supporting Google OAuth, passwordless Email OTP, WebAuthn Passkeys, and instant Guest mode (convertible to a full account) with Bearer token sync for mobile.

---

## The AI Family of Olympe

Each AI feature carries the name of a Greek figure whose story matches its job. The names are
for people (team, jury, users); code identifiers, routes and environment variables keep their
technical names.

| Name | Feature | Why this figure | Status |
| --- | --- | --- | --- |
| **Hermès** | Assistant that acts on the interface: language, text size, read aloud | Messenger and guide of the gods: understands the request, then acts | Live (web) |
| **Ariane** | Text simplification | Her thread leads out of the labyrinth, as a plain rewrite leads out of a dense text | Live, through Hermès |
| **Pythie** | Answers to the event FAQ in fr, mg and en | The oracle people came to question | Live, through Hermès and `GET /api/faq` |
| **Écho** | Voice dictation (Whisper) | The nymph who repeats what she hears | Live |
| **Calliope** | Welcome voice (ElevenLabs) | The muse whose name means "beautiful voice" | Live |
| **Iris** | Translation between fr, mg and en | The rainbow messenger linking worlds | Ready in `packages/ai`, not yet in the app |
| **Hydre** | Fallback chain across Groq, Gemini, OpenRouter and NVIDIA | Cut one head and another takes over | Live (server) |
| **Hestia** | On-device AI that works offline on Android | Goddess of the hearth, who never leaves home | Planned |
| **Atlas** | Sign language learning | Carries the world; named by the team for the learning module | In progress |

## System Architecture

```text
inclusion-kit/
├── apps/
│   ├── web/          # Next.js (App Router), Three.js 3D Landing, PWA (Serwist), Hono API
│   ├── mobile/       # Expo / React Native Android App, llama.rn, whisper.rn
│   └── extension/    # WXT Browser Extension (Manifest V3)
├── packages/
│   ├── contracts/    # Shared Zod schemas and typed API client
│   ├── ai/           # Multi-provider fallback chain, key rotation, and agent tools
│   ├── a11y/         # Shared accessibility state, reading comfort presets, and telemetry
│   └── i18n/         # Unified translation dictionaries (fr, mg, en)
└── content/          # Pre-generated audio assets, FAQ knowledge base, and partner logos
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Frontend** | Next.js, TypeScript, Tailwind CSS, shadcn/ui, Three.js / R3F, GSAP, Framer Motion |
| **Mobile App** | Expo, React Native, `llama.rn`, `whisper.rn`, Expo SecureStore / Camera / Speech |
| **Browser Extension** | WXT (WebExtension Framework, Manifest V3) |
| **Backend & Database** | Hono, Zod, Neon Serverless Postgres, Drizzle ORM, Better Auth |
| **AI & Voice** | Vercel AI SDK, Groq, Google Gemini, OpenRouter, NVIDIA NIM, ElevenLabs, Whisper |
| **Offline & Ops** | Serwist (PWA), Turborepo, pnpm, GitHub Actions CI, Docker, Vercel, EAS Build |

---

## Organizers & Values

Built around the four core values of the event—**Inclusion**, **Innovation**, **Collaboration**, and **Creativity**—and developed in the context of the hackathon organized by **Red Shalk Inclusion**, **JCI Antananarivo**, and **In Charge Madagascar**.

