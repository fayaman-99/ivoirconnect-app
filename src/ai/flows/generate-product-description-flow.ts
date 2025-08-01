
'use server';
/**
 * @fileOverview Flow Genkit pour la génération de descriptions de produits.
 */
import { ai } from '@/ai/genkit';
import { GenerateDescriptionInput } from '@/lib/interfaces';
import { geminiPro } from '@genkit-ai/googleai';

/**
 * Fonction wrapper exportée pour être utilisée par les actions serveur.
 * Appelle directement l'API de génération sans utiliser `defineFlow` pour plus de robustesse.
 */
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
  const { productName, categoryName } = input;

  // L'appel direct à `ai.generate` est l'approche la plus fiable ici.
  // Elle garantit que tous les arguments, y compris le modèle, sont correctement passés.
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
