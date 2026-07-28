# Queue Health Report

Checks to perform locally:

1. Verify Redis connectivity

```bash
# from container or host
redis-cli PING
```

2. Inspect queues via BullMQ UI or Redis keys

3. Enqueue a test job and confirm worker consumption

4. Validate retry/backoff by forcing an error on a test worker

5. Verify dead-letter queue: jobs with exhausted attempts are routed to DLQ (or stored as failed state)

Events to monitor:
- `workflow.started`
- `workflow.completed`
- `workflow.failed`
- `agent.started`
- `agent.completed`

Prometheus metrics to check:
- `workflow_duration_seconds`
- `agent_execution_seconds`
- BullMQ-specific metrics if instrumented
