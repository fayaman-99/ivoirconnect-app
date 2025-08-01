
'use server';
import { configureGenkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

// This is a server-only file.
// With the `use server` directive, this file can be imported by client components.
export const ai = configureGenkit({
  plugins: [googleAI({ apiKey: process.env.GEMINI_API_KEY })],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
