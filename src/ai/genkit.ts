
import { genkit, configureGenkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import { defineFlow, definePrompt } from 'genkit/ai';

// Ce fichier est uniquement pour la configuration côté serveur.
// Il ne doit PAS contenir la directive 'use server'.
export const ai = configureGenkit({
  plugins: [googleAI({ apiKey: process.env.GEMINI_API_KEY })],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
