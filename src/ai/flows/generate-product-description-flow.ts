
'use server';
/**
 * @fileOverview Flow Genkit pour la génération de descriptions de produits.
 * Cette version utilise un appel direct à `ai.generate` pour une robustesse maximale.
 */
import { ai } from '@/ai/genkit';
import { GenerateDescriptionInput } from '@/lib/interfaces';
import { geminiPro } from '@genkit-ai/googleai';

/**
 * Génère une description de produit en utilisant un appel direct à l'API Genkit.
 * C'est l'approche la plus fiable pour s'assurer que tous les arguments, 
 * y compris le modèle, sont correctement passés.
 * @param input - Les données d'entrée contenant le nom et la catégorie du produit.
 * @returns Une promesse qui se résout avec la description générée.
 */
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
  const { productName, categoryName } = input;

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
