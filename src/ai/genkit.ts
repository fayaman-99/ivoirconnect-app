/**
 * @fileOverview Centralized Genkit initialization.
 */
import {genkit, type GenkitPlugin} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

const plugins: any[] = [];

// Only enable the Google AI plugin if the API key is provided.
// This prevents the application from crashing if the key is not set.
if (process.env.GEMINI_API_KEY) {
  plugins.push(
    googleAI({
      // The Gemini 1.5 Flash model is a lightweight, fast and multimodal model.
      // We recommend using this model for production use cases.
      // For a list of available models, see
      // https://ai.google.dev/models/gemini
      model: 'gemini-1.5-flash',
    })
  );
}

export const ai = genkit({
  plugins,
  // Log all traces to the console.
  // In a production app, you would want to configure a different logger.
  logSinks: ['json'],
  // OpenTelemetry is used to export traces to a collector.
  telemetry: {
    instrumentation: {
      // Use gRPC with OTLP to export traces to a local collector.
      // An OTLP collector can then be configured to export traces to a
      // backend of your choice.
      // For more information, see https://opentelemetry.io/docs/
      // an d https://genkit.dev/docs/telemetry/opentelemetry
      //
      // In a production app, you would want to configure an OTLP collector.
      // For this sample, we will not be exporting traces.
      // otlp: {
      //   grpc: [
      //     {
      //       host: 'localhost',
      //       port: 4317,
      //     },
      //   ],
      // },
      jaeger: false,
    },
  },
});
