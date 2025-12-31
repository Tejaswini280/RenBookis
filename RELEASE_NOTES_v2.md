# RenBooks v2 Release Notes (Work in Progress)

## Highlights
- Observability: OpenTelemetry tracing enabled behind `OTEL_ENABLED=true` with OTLP HTTP exporter. Auto-instrumentation for HTTP, Express, Prisma.
- Integrations: Server now supports disconnect endpoint `DELETE /api/integrations/:integrationId` to match FE.
- Performance: Redis-backed response caching added to analytics and search endpoints.
- Multi-currency: New `/api/currency/rates` and `/convert`; Expense form auto-fetches FX rate; analytics aggregate on `amountBase`.

## Configuration
Set environment variables:
```
OTEL_ENABLED=true
OTEL_SERVICE_NAME=renbooks-server
OTEL_EXPORTER_OTLP_ENDPOINT=https://otel-collector.example.com/v1/traces
# Optional
OTEL_DEBUG=false

# Redis
REDIS_URL=redis://localhost:6379
```

## Next Planned Items
- AI/Agent: OCR confidence UI + suggestion loop.
- Performance: background analytics, broader caching.
- Advanced RBAC and multi-currency.
