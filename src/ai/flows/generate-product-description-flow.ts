
'use server';
/**
 * @fileOverview Flux Genkit pour la génération de descriptions de produits.
 * Cette version utilise un appel direct et explicite à `ai.generate` avec un identifiant de modèle
 * en chaîne de caractères pour une robustesse maximale face aux problèmes de configuration.
 */
import { ai } from '@/ai/genkit';
import { GenerateDescriptionInput } from '@/lib/interfaces';

/**
 * Génère une description de produit en utilisant un appel direct à l'API Genkit.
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

  // Appel direct et explicite à `ai.generate` avec l'ID du modèle.
  // Si cela échoue encore avec NOT_FOUND, le problème est lié à la configuration
  // de la clé API ou du projet Google Cloud, pas au code.
  try {
    const llmResponse = await ai.generate({
      model: 'gemini-pro',
      prompt: prompt,
      config: {
        // La température peut être ajustée pour plus ou moins de créativité.
        // temperature: 0.7 
      }
    });

    return llmResponse.text;
  } catch(error: any) {
     console.error("Erreur brute de Genkit lors de la génération:", error);
     // Renvoyer une erreur plus claire au client pour indiquer la cause probable
     if (error.message.includes('NOT_FOUND') || error.message.includes('404')) {
        throw new Error(`Le modèle 'gemini-pro' n'a pas été trouvé. Veuillez vérifier que l'API "Generative Language" est activée sur votre projet Google Cloud et que votre clé API est valide.`);
     }
     throw new Error(`La génération a échoué: ${error.message}`);
  }
}
