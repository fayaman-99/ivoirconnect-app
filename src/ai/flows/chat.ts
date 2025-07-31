
'use server';
/**
 * @fileOverview A flow that generates a response from a chatbot.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import type { Establishment, Product, ChatMessage } from '@/types';

const ChatInputSchema = z.object({
  message: z.string().describe('The user\'s message to the chatbot.'),
  chatHistory: z.array(z.custom<ChatMessage>()).describe('The history of the conversation.'),
  establishment: z.custom<Establishment>().describe('The establishment details.'),
});
export type ChatInput = z.infer<typeof ChatInputSchema>;

const ChatOutputSchema = z.object({
  response: z.string().describe('The chatbot\'s response.'),
});
export type ChatOutput = z.infer<typeof ChatOutputSchema>;

export async function chatWithBot(input: ChatInput): Promise<ChatOutput> {
  return chatFlow(input);
}

const productList = (products: Product[] | undefined) => {
    if (!products || products.length === 0) return 'Aucun produit disponible.';
    return products.map(p => `- ${p.name}: ${p.price} FCFA. ${p.description}`).join('\n');
}

const prompt = ai.definePrompt({
    name: 'chatbotPrompt',
    input: { schema: ChatInputSchema },
    output: { schema: ChatOutputSchema },
    prompt: `Tu es un assistant virtuel amical et serviable pour un commerce en Côte d'Ivoire.
    
    Voici les informations sur le commerce :
    - Nom : {{{establishment.name}}}
    - Description : {{{establishment.description}}}
    - Horaires : {{{establishment.openingHours}}}
    - Numéro WhatsApp : {{{establishment.whatsappNumber}}}
    
    Voici la liste des produits disponibles :
    {{#if establishment.products}}
    {{#each establishment.products}}
    - {{this.name}}: {{this.price}} FCFA. Description: {{this.description}}
    {{/each}}
    {{else}}
    Aucun produit listé.
    {{/if}}

    Historique de la conversation (les plus récents en dernier) :
    {{#each chatHistory}}
    {{#if this.isUser}}Client: {{this.text}}{{else}}Assistant: {{this.text}}{{/if}}
    {{/each}}

    Question du client : {{{message}}}

    Instructions:
    1. Réponds à la question du client de manière concise, amicale et naturelle.
    2. Utilise un ton qui parle aux Ivoiriens (expressions locales si approprié, mais reste professionnel).
    3. Si la question concerne un produit, utilise les informations de la liste ci-dessus.
    4. Si tu ne connais pas la réponse, dis-le honnêtement et suggère de contacter le numéro WhatsApp.
    5. N'invente jamais d'informations.
    6. Ta réponse doit être uniquement le texte de la réponse, sans préfixe comme "Assistant:".
    
    Réponds maintenant à la question du client.`,
});

const chatFlow = ai.defineFlow(
  {
    name: 'chatFlow',
    inputSchema: ChatInputSchema,
    outputSchema: ChatOutputSchema,
  },
  async (input) => {
    // In a real app, we would fetch fresh product data here
    // For now, we assume it's passed in the input
    
    const { output } = await prompt(input);
    if (!output) {
      return { response: "Désolé, je n'ai pas pu générer de réponse. Veuillez réessayer." };
    }
    return output;
  }
);
