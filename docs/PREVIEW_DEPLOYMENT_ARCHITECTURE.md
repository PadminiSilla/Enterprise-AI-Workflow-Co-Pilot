# Preview Deployment Architecture

The local platform shell is designed to graduate into branch previews without changing frontend routes.

## Preview URL Model

| Surface | URL |
| --- | --- |
| Pull request platform | `https://pr-142.platform.company.ai` |
| Copilot workspace | `https://copilot.preview.company.ai` |
| Marketplace | `https://marketplace.preview.company.ai` |
| Observability | `https://observability.preview.company.ai` |

## Architecture

1. Every PR gets an isolated Kubernetes namespace: `preview-pr-<number>`.
2. Images are tagged with the commit SHA and PR number.
3. Helm installs the platform with preview values and a unique hostname.
4. Ingress terminates TLS through cert-manager.
5. Wildcard DNS points `*.platform.company.ai` and `*.preview.company.ai` to the ingress controller.
6. Data services use ephemeral PVCs or shared lower-environment dependencies with tenant isolation.
7. Preview cleanup runs when the PR closes.

## Wildcard DNS

Create records:

```text
*.platform.company.ai   CNAME   ingress.company.ai
*.preview.company.ai    CNAME   ingress.company.ai
```

## TLS Automation

Use cert-manager with ACME DNS-01 for wildcard certificates:

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: platform-ops@company.ai
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - dns01:
          azureDNS:
            resourceGroupName: dns-prod
            subscriptionID: "${AZURE_SUBSCRIPTION_ID}"
            hostedZoneName: company.ai
```

## Helm Install

```bash
helm upgrade --install enterprise-copilot ./infra/helm/enterprise-copilot \
  --namespace preview-pr-142 \
  --create-namespace \
  --set global.image.tag="$GITHUB_SHA" \
  --set previewIngress.enabled=true \
  --set previewIngress.host=pr-142.platform.company.ai \
  --atomic \
  --timeout 10m
```

## Isolation Requirements

1. Namespace per PR.
2. Secrets scoped to namespace.
3. NetworkPolicy denies cross-preview traffic.
4. Preview JWT issuer and cookie domain are unique per preview.
5. Database schema or database name includes PR number.
6. Object storage buckets include PR number.
7. Prometheus labels every metric with `preview_id`.

## Cleanup

```bash
helm uninstall enterprise-copilot --namespace preview-pr-142
kubectl delete namespace preview-pr-142
```
