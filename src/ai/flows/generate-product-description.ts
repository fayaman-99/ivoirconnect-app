
'use server';
/**
 * @fileOverview A flow that generates a product description.
 *
 * - generateDescription - A function that generates a product description
 * based on the product name and category.
 * - GenerateDescriptionInput - The input type for the generateDescription function.
 * - GenerateDescriptionOutput - The return type for the generateDescription function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'zod';

const GenerateDescriptionInputSchema = z.object({
  productName: z
    .string()
    .describe('The name of the product for which to generate a description.'),
  categoryName: z
    .string()
    .describe('The category of the product.'),
});
export type GenerateDescriptionInput = z.infer<typeof GenerateDescriptionInputSchema>;

const GenerateDescriptionOutputSchema = z.object({
  description: z.string().describe('The generated product description.'),
});
export type GenerateDescriptionOutput = z.infer<typeof GenerateDescriptionOutputSchema>;


export async function generateDescription(input: GenerateDescriptionInput): Promise<GenerateDescriptionOutput> {
    return generateDescriptionFlow(input);
}


const prompt = ai.definePrompt({
    name: 'generateDescriptionPrompt',
    input: {schema: GenerateDescriptionInputSchema},
    output: {schema: GenerateDescriptionOutputSchema},
    prompt: `Tu es un expert en marketing pour les restaurants et commerces en Côte d'Ivoire.
    
    Génère une description de produit courte, percutante et appétissante (maximum 2-3 phrases) pour le produit suivant.
    Utilise un ton qui parle aux Ivoiriens. Mentionne que le produit est délicieux ou de grande qualité.

    Nom du produit: {{{productName}}}
    Catégorie: {{{categoryName}}}
    
    Réponds uniquement avec la description générée.`,
});

const generateDescriptionFlow = ai.defineFlow(
  {
    name: 'generateDescriptionFlow',
    inputSchema: GenerateDescriptionInputSchema,
    outputSchema: GenerateDescriptionOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input, { model: googleAI.model('gemini-1.5-flash') });
    if (!output) {
      throw new Error('La génération de la description a échoué.');
    }
    return output;
  }
);
