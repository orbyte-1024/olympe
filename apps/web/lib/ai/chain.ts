import type { AiProvider, AiRequest, AiResult } from "./types";

/**
 * Chaîne de secours : le premier fournisseur configuré qui répond gagne.
 * Un échec (clé révoquée, quota, 5xx) passe au suivant sans interrompre l'appelant.
 */
export class AiChain {
  constructor(private readonly providers: readonly AiProvider[]) {}

  async complete(request: AiRequest, signal?: AbortSignal): Promise<AiResult> {
    const failures: string[] = [];

    for (const provider of this.providers) {
      if (!provider.available()) continue;
      try {
        return await provider.complete(request, signal);
      } catch (error) {
        failures.push(`${provider.id}: ${error instanceof Error ? error.message : "échec"}`);
      }
    }

    throw new Error(`Aucun fournisseur disponible (${failures.join(" ; ") || "aucune clé"})`);
  }
}
