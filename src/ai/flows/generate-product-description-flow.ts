
'use server';
/**
 * @fileOverview Flow Genkit pour la génération de descriptions de produits.
 */
import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { GenerateDescriptionInputSchema, GenerateDescriptionInput } from '@/lib/interfaces';
import { geminiPro } from '@genkit-ai/googleai';

// La définition du Flow est séparée de la fonction d'exportation pour une meilleure clarté.
const generateDescriptionFlow = ai.defineFlow(
  {
    name: 'generateDescriptionFlow',
    inputSchema: GenerateDescriptionInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    const { productName, categoryName } = input;

    // Le prompt est maintenant construit et envoyé directement dans l'appel `generate`.
    // C'est l'approche la plus directe et la plus fiable.
    const llmResponse = await ai.generate({
      model: geminiPro,
      prompt: `Tu es un expert en marketing digital spécialisé dans l'agro-alimentaire en Côte d'Ivoire.
Génère une description de produit engageante, attrayante et marketing en 3 phrases maximum.
Utilise un ton qui donne envie au client d'acheter.

Nom du produit : ${productName}
Catégorie : ${categoryName}

Description générée :`,
    });

    return llmResponse.text;
  }
);

// Fonction wrapper exportée pour être utilisée par les actions serveur
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
    return await generateDescriptionFlow(input);
}
