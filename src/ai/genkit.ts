
'use server';
/**
 * @fileoverview This file initializes the Genkit AI platform with the Google AI plugin.
 * It configures and exports a global `ai` object that can be used throughout the application
 * to interact with generative models, define flows, and manage AI-related tasks.
 *
 * By centralizing the Genkit initialization, we ensure that the AI capabilities are
 * consistently configured and easily accessible.
 */

import { genkit } from '@genkit-ai/ai';
import { googleAI } from '@genkit-ai/googleai';

// This is the correct initialization for Genkit v0.5.1
export const ai = genkit({
  plugins: [
    googleAI({
      // The API version can be specified if needed, e.g., 'v1beta'.
      // apiVersion: 'v1beta',
    }),
  ],
  // Log level can be set to 'debug' for detailed operational logging, or 'info' for less noise.
  // We keep it minimal for production.
  logLevel: 'warn', 
  // Enable OpenTelemetry for tracing and metrics. This is useful for monitoring
  // and debugging AI flows in production environments.
  enableTracingAndMetrics: true,
});
