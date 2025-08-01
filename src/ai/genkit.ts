
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

// Ce fichier est uniquement pour la configuration côté serveur.
// Il ne doit PAS contenir la directive 'use server'.

// L'initialisation la plus simple possible. La clé API est automatiquement
// lue depuis process.env.GEMINI_API_KEY par le plugin googleAI.
export const ai = genkit({
  plugins: [
    googleAI(),
  ],
  // Activer le traçage peut aider à déboguer les appels sortants.
  enableTracingAndMetrics: true,
});
