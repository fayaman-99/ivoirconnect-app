/**
 * @fileOverview Centralized Genkit initialization.
 */
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {firebase} from '@genkit-ai/firebase';

const plugins: any[] = [firebase(), googleAI()];

export const ai = genkit({
  plugins,
});
