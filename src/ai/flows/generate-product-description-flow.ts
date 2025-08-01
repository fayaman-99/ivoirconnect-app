
'use server';
/**
 * @fileOverview Flux Genkit pour la génération de descriptions de produits.
 * Cette version utilise un appel direct et explicite à `ai.generate` pour une robustesse maximale,
 * en s'assurant que tous les arguments, y compris le modèle, sont correctement passés.
 */
import { ai } from '@/ai/genkit';
import { geminiPro } from '@genkit-ai/googleai'; // Importation directe depuis la source
import { GenerateDescriptionInput } from '@/lib/interfaces';

/**
 * Génère une description de produit en utilisant un appel direct à l'API Genkit.
 * C'est l'approche la plus fiable pour résoudre les erreurs "Must supply a model".
 * @param input - Les données d'entrée contenant le nom et la catégorie du produit.
 * @returns Une promesse qui se résout avec la description générée.
 */
export async function generateDescription(input: GenerateDescriptionInput): Promise<string> {
  const { productName, categoryName } = input;

  // Construction manuelle et explicite du prompt
  const prompt = `Tu es un expert en marketing digital spécialisé dans l'agro-alimentaire en Côte d'Ivoire.
Génère une description de produit engageante, attrayante et marketing en 3 phrases maximum.
Utilise un ton qui donne envie au client d'acheter.

Nom du produit : ${productName}
Catégorie : ${categoryName}

Description générée :`;

  // Appel direct et explicite à `ai.generate` avec le modèle spécifié
  const llmResponse = await ai.generate({
    model: geminiPro,
    prompt: prompt,
    config: {
        // Optionnel: vous pouvez ajouter une configuration de température ici si besoin
        // temperature: 0.7
    }
  });

  return llmResponse.text;
}
