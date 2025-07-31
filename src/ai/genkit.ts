/**
 * @fileOverview Centralized Genkit initialization.
 */
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

const plugins: any[] = [];

// Only enable the Google AI plugin if the API key is provided.
// This prevents the application from crashing if the key is not set.
if (process.env.GEMINI_API_KEY) {
  plugins.push(
    googleAI()
  );
}

export const ai = genkit({
  plugins,
});
