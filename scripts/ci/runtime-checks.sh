#!/usr/bin/env bash
set -euo pipefail

# Runtime checks for orchestration services
# Usage: runtime-checks.sh <orchestrator-url>
ORCH=${1:-http://localhost:8120}

echo "Checking orchestrator metrics"
curl -f ${ORCH}/metrics | head -n 2 || true

echo "Checking orchestrator health"
curl -f ${ORCH}/ || true

# Optionally run a workflow execution test if OPENAI_API_KEY is available
if [ -n "${OPENAI_API_KEY:-}" ]; then
  echo "Triggering test workflow"
  JOB=$(curl -s -X POST ${ORCH}/api/v1/workflows/execute -H 'Content-Type: application/json' -d '{"workflowId":"research-basic","input":{"prompt":"CI test"}}') || true
  echo "Triggered: $JOB"
fi
