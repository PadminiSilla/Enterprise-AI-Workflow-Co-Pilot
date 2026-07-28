# Local HTTPS Certificates

Recommended local TLS path:

```powershell
winget install FiloSottile.mkcert
mkcert -install
mkcert platform.local copilot.local marketplace.local observability.local api.platform.local localhost 127.0.0.1
```

The provided Caddy reverse proxy can also issue internal local certificates automatically:

```powershell
docker compose -f infra/docker/docker-compose.dev.yml --profile proxy up -d reverse-proxy
```

For browser trust, install the generated Caddy root certificate from the `platform-caddy-data` volume or use `mkcert -install`.
