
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

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { defineFlow, run } from '@genkit-ai/ai';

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

// Define the main prompt for the AI model.
const productDescriptionPrompt = ai.definePrompt(
  {
    name: 'productDescriptionPrompt',
    inputSchema: GenerateProductDescriptionInputSchema,
    output: { schema: GenerateProductDescriptionOutputSchema },
  },
  `You are a marketing expert for Ivorian restaurants and shops.
Your task is to write a short, appealing, and delicious-sounding description for a product.
The description should be in French and make the customer want to buy it immediately.

Product Name: {{{name}}}
Category: {{{category}}}

Generate a single, compelling paragraph for the product description.
Do not include the product name in the description itself.
Keep it concise and appetizing.
`
);

// Define the flow that uses the prompt to generate the description.
const generateProductDescriptionFlow = defineFlow(
  {
    name: 'generateProductDescriptionFlow',
    inputSchema: GenerateProductDescriptionInputSchema,
    outputSchema: GenerateProductDescriptionOutputSchema,
  },
  async input => {
    const llmResponse = await productDescriptionPrompt.generate({
      input: input,
    });

    const output = llmResponse.output();
    if (!output) {
      throw new Error('AI failed to generate a description.');
    }
    return output;
  }
);

/**
 * A server action that generates a product description using an AI flow.
 * This wrapper function is what the client-side components will call.
 * @param input - The product details (name and category).
 * @returns An object containing the generated description.
 */
export async function generateProductDescription(
  input: GenerateProductDescriptionInput
): Promise<GenerateProductDescriptionOutput> {
  return await run(generateProductDescriptionFlow, input);
}
