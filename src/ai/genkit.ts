
/**
 * @fileoverview This file initializes the Genkit AI platform with the Google AI plugin.
 * It configures and exports a global `ai` object that can be used throughout the application
 * to interact with generative models, define flows, and manage AI-related tasks.
 *
 * By centralizing the Genkit initialization, we ensure that the AI capabilities are
 * consistently configured and easily accessible.
 */

import { genkit, configureGenkit } from '@genkit-ai/ai';
import { googleAI } from '@genkit-ai/googleai';

// Configure the Genkit platform with the Google AI plugin.
// This makes Google's generative AI models, like Gemini, available for use.
configureGenkit({
  plugins: [
    googleAI({
      // The API version can be specified if needed, e.g., 'v1beta'.
      // apiVersion: 'v1beta', 
    }),
  ],
  // Log level can be set to 'debug' for detailed operational logging, or 'info' for less noise.
  logLevel: 'info',
  // Enable OpenTelemetry for tracing and metrics. This is useful for monitoring
  // and debugging AI flows in production environments.
  enableTracingAndMetrics: true,
});

// Export the configured genkit instance for use in other parts of the application.
export { genkit as ai };
