
'use server';

/**
 * @fileOverview Flow to generate a product description using AI.
 */

import { z } from 'zod';
import { ai } from '@/ai/genkit';
import { GenerateDescriptionInput } from '@/lib/actions';


const descriptionGenerationPrompt = ai.definePrompt({
    name: 'productDescriptionPrompt',
    input: { schema: z.object({
        productName: z.string(),
        categoryName: z.string(),
    }) },
    prompt: `
        Tu es un expert en marketing digital spécialisé dans le marché de la Côte d'Ivoire.
        Ta mission est de rédiger une description de produit courte (2-3 phrases maximum), percutante et attractive pour un menu en ligne.

        Utilise un ton engageant et appétissant. Mets en avant la qualité et la saveur du produit.
        Adapte le style en fonction de la catégorie du produit.

        Voici les informations sur le produit :
        - Nom du produit : {{productName}}
        - Catégorie : {{categoryName}}

        Rédige uniquement la description, sans introduction ni conclusion.
    `,
});

const generateDescriptionFlow = ai.defineFlow(
    {
        name: 'generateDescriptionFlow',
        inputSchema: z.object({
            productName: z.string(),
            categoryName: z.string(),
        }),
        outputSchema: z.string(),
    },
    async (input) => {
        const llmResponse = await ai.generate({
            prompt: {
                ...descriptionGenerationPrompt,
                input,
            },
            config: {
                temperature: 0.8,
            },
            model: 'googleai/gemini-1.5-flash-latest',
        });

        return llmResponse.text;
    }
);


export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
    if (!input.productName || !input.categoryName) {
        throw new Error("Le nom du produit et la catégorie sont requis.");
    }
    return generateDescriptionFlow(input);
}
