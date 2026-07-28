# Internal API Security

Internal requests between services are protected using HMAC signatures:

Headers added to internal requests by the API gateway:
- `x-request-id`: UUID for the request
- `x-request-timestamp`: epoch millis when signed
- `x-internal-signature`: HMAC-SHA256 of `METHOD\nPATH\nTIMESTAMP\nBODY_HASH` using `INTERNAL_SERVICE_SECRET`

Services verify signatures and reject stale requests older than 2 minutes to prevent replay.

Recommendations:
- Rotate `INTERNAL_SERVICE_SECRET` periodically and update all services together.
- Use dedicated API keys for non-service integrations.
