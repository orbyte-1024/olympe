import "server-only";
import { createAiFromEnv } from "@inclusion-kit/ai";

// One chain per server process so key rotation and cooldowns persist across requests.
// server-only: importing this from a client component fails the build, keeping keys off the bundle.
export const ai = createAiFromEnv();
