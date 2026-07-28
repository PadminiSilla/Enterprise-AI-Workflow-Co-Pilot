# API Gateway

Production-grade API Gateway for Enterprise AI Workflow Copilot built with Fastify, TypeScript, and enterprise middleware.

## Overview

The API Gateway is the single entry point for all client requests to the platform. It handles:
- **Authentication**: JWT validation via Azure AD
- **Authorization**: RBAC and permission enforcement
- **Tenant isolation**: Multi-tenant request context management
- **Rate limiting**: Redis-backed rate limiting
- **Health checks**: Comprehensive service health monitoring
- **Observability**: Structured logging with Pino and OpenTelemetry tracing
- **Proxy routing**: HTTP proxy to backend microservices

## Architecture

```
Client Request
    ↓
Fastify Server
    ├─ CORS & Security Headers (Helmet)
    ├─ Rate Limiter (Redis)
    ├─ Error Handler
    ├─ Auth Middleware (JWT)
    ├─ Tenant Context Middleware
    └─ Route Handler/Proxy
        ├─ /api/v1/auth → Auth Service
        ├─ /api/v1/workflows → Workflow Service
        └─ /api/v1/agents → Agent Service
```

## Features

### 🔐 Security
- JWT authentication with Azure AD integration
- Role-based access control (RBAC)
- CORS with configurable origins
- Helmet.js for HTTP security headers
- Rate limiting per tenant/IP

### 📊 Observability
- Structured logging with Pino
- OpenTelemetry tracing support
- Request/response tracing with trace IDs
- Health check endpoints (live, ready, detailed)
- Performance metrics collection

### 🚀 Performance
- Redis-backed rate limiting and caching
- HTTP/1.1 keepalive connections
- Efficient request routing
- Compression support

### 🏗️ Enterprise-Ready
- Multi-tenant context injection
- Centralized error handling
- Configuration validation with Zod
- TypeScript for type safety
- Docker multi-stage build

## Getting Started

### Prerequisites
- Node.js 20+
- Redis (for rate limiting)
- Environment variables configured (see `.env.example`)

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

Key configuration:
- `JWT_SECRET`: JWT signing secret (min 32 chars)
- `REDIS_URL`: Redis connection string
- `AUTH_SERVICE_URL`: Auth service endpoint
- `WORKFLOW_SERVICE_URL`: Workflow service endpoint
- `AGENT_SERVICE_URL`: Agent service endpoint

### Development

```bash
npm run dev
```

Server starts on `http://0.0.0.0:8080` with hot-reload.

### Build

```bash
npm run build
```

Compiles TypeScript to JavaScript in `dist/`.

### Production

```bash
npm start
```

## API Endpoints

### Gateway Info
```
GET /api/v1
```
Returns service info and list of proxy routes.

### Health Checks
```
GET /health          # Detailed health check
GET /health/live    # Kubernetes liveness probe
GET /health/ready   # Kubernetes readiness probe
```

### Proxy Routes

#### Auth Service
```
POST   /api/v1/auth/login
GET    /api/v1/auth/verify
POST   /api/v1/auth/refresh
```

#### Workflow Service
```
GET    /api/v1/workflows
POST   /api/v1/workflows
GET    /api/v1/workflows/{id}
POST   /api/v1/workflows/{id}/trigger
```

#### Agent Service
```
GET    /api/v1/agents
POST   /api/v1/agents/{id}/invoke
GET    /api/v1/agents/{id}/status
```

## Middleware

### Authentication Middleware (`src/middleware/auth.ts`)
- JWT token validation
- User context extraction
- Permission-based access control

### Tenant Context Middleware (`src/middleware/tenantContext.ts`)
- Tenant ID extraction (from path, query, or JWT)
- Request-scoped tenant context
- Trace ID generation and propagation

### Error Handler Middleware (`src/middleware/errorHandler.ts`)
- Centralized error handling
- Structured error responses
- Request tracking for debugging

## Docker

### Build

```bash
docker build -t api-gateway:latest .
```

### Run

```bash
docker run -p 8080:8080 \
  -e JWT_SECRET=your-secret \
  -e REDIS_URL=redis://redis:6379 \
  -e AUTH_SERVICE_URL=http://auth-service:3001 \
  api-gateway:latest
```

## Monitoring

### Health Check Response

```json
{
  "status": "healthy",
  "checks": {
    "redis": { "status": "up", "latency": 2 },
    "auth": { "status": "up", "latency": 45 },
    "workflow": { "status": "up", "latency": 52 },
    "agent": { "status": "up", "latency": 38 }
  },
  "timestamp": "2026-05-22T10:30:45.123Z",
  "uptime": 3600.5
}
```

### Logs

Logs are structured JSON (production) or pretty-printed (development):

```json
{
  "level": 30,
  "time": 1234567890000,
  "service": "api-gateway",
  "path": "/api/v1/workflows",
  "method": "GET",
  "tenantId": "tenant-123",
  "msg": "Incoming request"
}
```

## Performance Considerations

- **Rate Limiting**: 300 requests per 60 seconds (configurable)
- **Timeout**: 5 seconds for upstream service checks
- **Compression**: Automatic gzip compression
- **Connection Pooling**: Keep-alive enabled for backend connections

## Error Handling

All errors return a standardized response:

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or missing authentication token",
    "details": {}
  },
  "meta": {
    "timestamp": "2026-05-22T10:30:45.123Z",
    "traceId": "1234567890-abc123"
  }
}
```

## Contributing

1. Follow TypeScript strict mode rules
2. Run ESLint before committing: `npm run lint`
3. Format code: `npm run format`
4. Add type definitions for all functions
5. Update tests and documentation

## License

Proprietary - Enterprise AI Workflow Copilot

