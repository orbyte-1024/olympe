import { config } from "dotenv";
import { fileURLToPath } from "node:url";

// Next loads .env.local itself; drizzle-kit, seeds, health checks and tests do not.
config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });
