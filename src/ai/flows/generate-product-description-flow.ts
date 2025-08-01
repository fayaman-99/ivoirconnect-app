
'use server';

/**
 * @fileOverview An AI flow for generating product descriptions.
 *
 * This file defines a Genkit flow that takes a product name and category
 * and returns a compelling, marketing-oriented description suitable for an
 * online menu, with a focus on the Ivorian context.
 *
 * - generateProductDescription: The exported function that clients call.
 * - GenerateProductDescriptionInput: The Zod schema for the input.
 * - GenerateProductDescriptionOutput: The Zod schema for the output.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { defineFlow } from '@genkit-ai/ai';

// Define the schema for the input of the description generation flow.
export const GenerateProductDescriptionInputSchema = z.object({
  name: z.string().describe('The name of the product.'),
  category: z.string().describe('The category the product belongs to.'),
});
export type GenerateProductDescriptionInput = z.infer<
  typeof GenerateProductDescriptionInputSchema
>;

// Define the schema for the output of the flow.
export const GenerateProductDescriptionOutputSchema = z.object({
  description: z.string().describe('The generated product description.'),
});
export type GenerateProductDescriptionOutput = z.infer<
  typeof GenerateProductDescriptionOutputSchema
>;

// Define the main prompt for the AI model based on user feedback.
const productDescriptionPrompt = ai.definePrompt({
  name: 'productDescriptionPrompt',
  inputSchema: GenerateProductDescriptionInputSchema,
  output: { schema: GenerateProductDescriptionOutputSchema },
  prompt: `Tu es un expert en marketing pour des restaurants et commerces ivoiriens.
Ta tâche est de rédiger une description de produit en 2 ou 3 phrases.
Le ton doit être à la fois familier, convivial, et avoir une petite touche de sophistication.
La description doit être en français et donner envie au client de l'acheter immédiatement.

Nom du produit : {{{name}}}
Catégorie : {{{category}}}

Génère un petit paragraphe de 2 à 3 phrases maximum pour la description du produit.
N'inclus pas le nom du produit dans la description elle-même.
Rends la description concise et appétissante.
`,
});

// Define the flow that uses the prompt to generate the description.
const generateProductDescriptionFlow = defineFlow(
  {
    name: 'generateProductDescriptionFlow',
    inputSchema: GenerateProductDescriptionInputSchema,
    outputSchema: GenerateProductDescriptionOutputSchema,
  },
  async (input) => {
    const llmResponse = await productDescriptionPrompt(input);
    const output = llmResponse.output;

    if (!output) {
      throw new Error("L'IA n'a pas réussi à générer une description.");
    }
    return output;
  }
);

/**
 * A server action that generates a product description by running the AI flow.
 * This wrapper function is what the client-side components will call.
 * @param input - The product details (name and category).
 * @returns An object containing the generated description.
 */
export async function generateProductDescription(
  input: GenerateProductDescriptionInput
): Promise<GenerateProductDescriptionOutput> {
  // We directly call the flow function with the provided input.
  return await generateProductDescriptionFlow(input);
}
