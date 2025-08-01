
'use server';
/**
 * @fileOverview Flux Genkit pour la génération de descriptions de produits.
 * Cette version utilise un appel direct et explicite à `ai.generate` en passant
 * l'ID du modèle en tant que chaîne de caractères pour une fiabilité maximale.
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

  // Appel direct et explicite à `ai.generate` avec l'ID du modèle correct.
  // C'est la méthode la plus robuste pour éviter les erreurs de référence de modèle.
  const llmResponse = await ai.generate({
    model: 'gemini-1.5-flash', // Utilisation de l'identifiant de modèle fourni par l'utilisateur
    prompt: prompt,
    config: {
        // Optionnel: vous pouvez ajouter une configuration de température ici si besoin
        // temperature: 0.7
    }
  });

  return llmResponse.text;
}
