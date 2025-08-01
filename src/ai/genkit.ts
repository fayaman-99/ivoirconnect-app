import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

// Ce fichier est uniquement pour la configuration côté serveur.
// Il ne doit PAS contenir la directive 'use server'.

// Récupération de la clé API avec une vérification explicite.
const geminiApiKey = process.env.GEMINI_API_KEY;

if (!geminiApiKey) {
  // Cette erreur sera visible dans les logs du serveur si la clé est manquante.
  console.error("ERREUR CRITIQUE: La variable d'environnement GEMINI_API_KEY n'est pas définie.");
}

export const ai = genkit({
  plugins: [
    googleAI({
      // Transmission explicite de la clé API.
      apiKey: geminiApiKey,
    }),
  ],
  // Activer le traçage peut aider à déboguer les appels sortants.
  enableTracingAndMetrics: true,
});
