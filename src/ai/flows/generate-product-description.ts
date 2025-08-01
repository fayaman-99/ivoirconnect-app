
'use server';
/**
 * @fileOverview Flux Genkit pour la génération de descriptions de produits.
 * Ce flux utilise definePrompt et defineFlow pour une approche structurée et robuste.
 */
import { ai } from '@/ai/genkit';
import { GenerateDescriptionInput, GenerateDescriptionInputSchema } from '@/lib/interfaces';
import { z } from 'zod';

const GenerateDescriptionOutputSchema = z.string().describe("La description marketing du produit générée.");

const productDescriptionPrompt = ai.definePrompt({
  name: 'productDescriptionPrompt',
  input: { schema: GenerateDescriptionInputSchema },
  output: { schema: GenerateDescriptionOutputSchema },

  prompt: `Tu es un expert en marketing digital spécialisé dans l'agro-alimentaire en Côte d'Ivoire.
Génère une description de produit engageante, attrayante et marketing en 3 phrases maximum.
Utilise un ton qui donne envie au client d'acheter.

Nom du produit : {{{productName}}}
Catégorie : {{{categoryName}}}

Description générée :`,

  config: {
    model: 'gemini-pro',
    temperature: 0.7, // Un peu de créativité
  },
});


const generateDescriptionFlow = ai.defineFlow(
  {
    name: 'generateDescriptionFlow',
    inputSchema: GenerateDescriptionInputSchema,
    outputSchema: GenerateDescriptionOutputSchema,
  },
  async (input) => {
    const llmResponse = await productDescriptionPrompt(input);
    return llmResponse.output!;
  }
);


/**
 * Fonction principale exportée qui exécute le flux de génération de description.
 * @param input - Les données d'entrée contenant le nom et la catégorie du produit.
 * @returns Une promesse qui se résout avec la description générée.
 */
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
  return await generateDescriptionFlow(input);
}
