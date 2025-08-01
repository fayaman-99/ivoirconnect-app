
'use server';
/**
 * @fileOverview Flow Genkit pour la génération de descriptions de produits.
 */
import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { GenerateDescriptionInputSchema, GenerateDescriptionInput } from '@/lib/interfaces';
import { geminiPro } from '@genkit-ai/googleai';


const descriptionGenerationPrompt = ai.definePrompt({
    name: 'productDescriptionPrompt',
    input: { schema: GenerateDescriptionInputSchema },
    model: geminiPro,
    prompt: `Tu es un expert en marketing digital spécialisé dans l'agro-alimentaire en Côte d'Ivoire.
    Génère une description de produit engageante, attrayante et marketing en 3 phrases maximum.
    Utilise un ton qui donne envie au client d'acheter.

    Nom du produit : {{{productName}}}
    Catégorie : {{{categoryName}}}

    Description générée :`,
});

const generateDescriptionFlow = ai.defineFlow(
  {
    name: 'generateDescriptionFlow',
    inputSchema: GenerateDescriptionInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    const llmResponse = await descriptionGenerationPrompt(input);
    return llmResponse.text;
  }
);

// Fonction wrapper exportée pour être utilisée par les actions serveur
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
    return await generateDescriptionFlow(input);
}
