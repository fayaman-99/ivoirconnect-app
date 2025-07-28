
'use server';
/**
 * @fileOverview Un agent IA pour générer des descriptions de produits.
 *
 * - generateProductDescription - Une fonction qui gère la génération de la description.
 * - GenerateProductDescriptionInput - Le type d'entrée pour la fonction.
 * - GenerateProductDescriptionOutput - Le type de retour pour la fonction.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateProductDescriptionInputSchema = z.object({
  name: z.string().describe("Le nom du produit."),
  category: z.string().describe("La catégorie du produit."),
});
export type GenerateProductDescriptionInput = z.infer<typeof GenerateProductDescriptionInputSchema>;

const GenerateProductDescriptionOutputSchema = z.object({
  description: z.string().describe("La description générée pour le produit."),
});
export type GenerateProductDescriptionOutput = z.infer<typeof GenerateProductDescriptionOutputSchema>;

export async function generateProductDescription(input: GenerateProductDescriptionInput): Promise<GenerateProductDescriptionOutput> {
  return generateProductDescriptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateProductDescriptionPrompt',
  input: { schema: GenerateProductDescriptionInputSchema },
  output: { schema: GenerateProductDescriptionOutputSchema },
  prompt: `Vous êtes un expert en marketing spécialisé dans la gastronomie et le commerce en Côte d'Ivoire.
Votre tâche est de rédiger une description de produit courte (1-2 phrases), accrocheuse et alléchante en français.
La description doit donner envie aux clients de commander le produit.

Utilisez les informations suivantes :
Nom du produit : {{{name}}}
Catégorie : {{{category}}}

Générez une description qui soit à la fois descriptive et vendeuse. Mettez en avant la fraîcheur, le goût, ou l'authenticité du produit.`,
});

const generateProductDescriptionFlow = ai.defineFlow(
  {
    name: 'generateProductDescriptionFlow',
    inputSchema: GenerateProductDescriptionInputSchema,
    outputSchema: GenerateProductDescriptionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
