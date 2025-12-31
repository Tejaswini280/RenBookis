/*
  OpenTelemetry initialization for RenBooks server
  - Enabled with env OTEL_ENABLED=true
  - Exports traces to OTLP HTTP endpoint if OTEL_EXPORTER_OTLP_ENDPOINT set
*/
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

// Guard: only enable if explicitly toggled
if (process.env.OTEL_ENABLED === 'true') {
  try {
    // Optional diagnostics for troubleshooting
    if (process.env.OTEL_DEBUG === 'true') {
      diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);
    }

    // Prefer env vars for service/resource configuration
    // e.g., OTEL_SERVICE_NAME, OTEL_RESOURCE_ATTRIBUTES

    const traceExporter = new OTLPTraceExporter({
      // Defaults to http://localhost:4318/v1/traces if not provided
      url: process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT || process.env.OTEL_EXPORTER_OTLP_ENDPOINT || undefined,
      headers: process.env.OTEL_EXPORTER_OTLP_HEADERS || undefined,
    } as any);

    const sdk = new NodeSDK({
      traceExporter,
      instrumentations: getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-http': { enabled: true },
        '@opentelemetry/instrumentation-express': { enabled: true },
        '@prisma/instrumentation': { enabled: true },
      } as any),
    });

    // Start SDK immediately
    try {
      sdk.start();
      if (process.env.OTEL_DEBUG === 'true') {
        // eslint-disable-next-line no-console
        console.log('[otel] OpenTelemetry SDK started');
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[otel] Failed to start OpenTelemetry SDK', err);
    }

    // Ensure graceful shutdown
    process.on('SIGTERM', () => { sdk.shutdown().catch(() => {}); });
    process.on('SIGINT', () => { sdk.shutdown().catch(() => {}); });
} catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[otel] Initialization error', e);
  }
}


