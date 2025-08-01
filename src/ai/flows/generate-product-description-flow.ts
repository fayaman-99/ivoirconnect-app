
'use server';

/**
 * @fileOverview Flow to generate a product description using AI.
 * 
 * - generateDescription - A function that generates a product description.
 * - GenerateDescriptionInput - The input type for the generateDescription function.
 */

import { z } from 'zod';
import { generate } from 'genkit/generate';
import { ai } from '@/ai/genkit';

export const GenerateDescriptionInputSchema = z.object({
  productName: z.string().describe('The name of the product.'),
  categoryName: z.string().describe('The name of the product category.'),
});
export type GenerateDescriptionInput = z.infer<typeof GenerateDescriptionInputSchema>;

const descriptionGenerationPrompt = `
Tu es un expert en marketing digital spécialisé dans le marché de la Côte d'Ivoire.
Ta mission est de rédiger une description de produit courte (2-3 phrases maximum), percutante et attractive pour un menu en ligne.

Utilise un ton engageant et appétissant. Mets en avant la qualité et la saveur du produit.
Adapte le style en fonction de la catégorie du produit.

Voici les informations sur le produit :
- Nom du produit : {{productName}}
- Catégorie : {{categoryName}}

Rédige uniquement la description, sans introduction ni conclusion.
`;

export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
    if (!input.productName || !input.categoryName) {
        throw new Error("Le nom du produit et la catégorie sont requis.");
    }

    const llmResponse = await generate({
        model: 'gemini-1.5-flash-latest',
        prompt: descriptionGenerationPrompt,
        input: input,
        config: {
            temperature: 0.8,
        },
    });

    return llmResponse.text();
}
