
'use server';
/**
 * @fileOverview Flow to generate product descriptions.
 *
 * - generateDescription - A function that generates a product description based on its name.
 * - GenerateDescriptionInput - The input type for the generateDescription function.
 * - GenerateDescriptionOutput - The return type for the generateDescription function.
 */
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'zod';

// Initialize Genkit AI
export const ai = genkit({
  plugins: [
    googleAI({
      // The API key is read from the GOOGLE_API_KEY environment variable.
    }),
  ],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

const GenerateDescriptionInputSchema = z.object({
  productName: z.string().describe('The name of the product.'),
});
export type GenerateDescriptionInput = z.infer<typeof GenerateDescriptionInputSchema>;

const GenerateDescriptionOutputSchema = z.object({
  description: z
    .string()
    .describe('A compelling, short, and marketable product description in French.'),
});
export type GenerateDescriptionOutput = z.infer<typeof GenerateDescriptionOutputSchema>;

export async function generateDescription(
  input: GenerateDescriptionInput
): Promise<GenerateDescriptionOutput> {
  return generateDescriptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDescriptionPrompt',
  input: { schema: GenerateDescriptionInputSchema },
  output: { schema: GenerateDescriptionOutputSchema },
  prompt: `
    Tu es un expert en marketing pour des commerces en Côte d'Ivoire.
    Génère une description de produit courte, vendeuse et attrayante en français pour le produit suivant.
    La description doit être adaptée au contexte ivoirien si possible, sans être un cliché.
    
    Nom du produit : {{{productName}}}
  `,
});

const generateDescriptionFlow = ai.defineFlow(
  {
    name: 'generateDescriptionFlow',
    inputSchema: GenerateDescriptionInputSchema,
    outputSchema: GenerateDescriptionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
