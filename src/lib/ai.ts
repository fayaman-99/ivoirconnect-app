
'use server';

import { configureGenkit, genkit } from '@genkit-ai/core';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'zod';

configureGenkit({
  plugins: [googleAI({ apiVersion: 'v1beta' })],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

export const descriptionSuggestionFlow = genkit.defineFlow(
  {
    name: 'descriptionSuggestionFlow',
    inputSchema: z.string().describe("Le nom de l'établissement"),
    outputSchema: z.string().describe("La suggestion de description"),
  },
  async (establishmentName) => {
    const prompt = `
        Tu es un expert en marketing pour les commerces en Côte d'Ivoire.
        Génère une description courte (2-3 phrases maximum), attrayante et percutante pour un établissement nommé "${establishmentName}".
        La description doit donner envie aux clients de venir.
        Utilise un ton chaleureux et accueillant.
        Ne renvoie que la description, sans aucune phrase d'introduction comme "Voici une suggestion :".
    `;

    const llmResponse = await genkit.generate({
      prompt: prompt,
      model: googleAI.model('gemini-1.5-flash-latest'),
      config: {
        temperature: 0.8,
      },
    });

    return llmResponse.text();
  }
);

export async function suggestDescription(establishmentName: string) {
    if (!establishmentName) {
        return { error: "Le nom de l'établissement est requis." };
    }
    try {
        const description = await descriptionSuggestionFlow(establishmentName);
        return { description };
    } catch(err: any) {
        console.error("Erreur lors de la suggestion IA:", err);
        return { error: "Le service de suggestion est momentanément indisponible." };
    }
}

    