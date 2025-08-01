import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import { geminiPro } from '@genkit-ai/googleai';

// Ce fichier est uniquement pour la configuration côté serveur.
// Il ne doit PAS contenir la directive 'use server'.
export const ai = genkit({
  plugins: [googleAI({ apiKey: process.env.GEMINI_API_KEY })],
  enableTracingAndMetrics: true,
});

export { geminiPro };
