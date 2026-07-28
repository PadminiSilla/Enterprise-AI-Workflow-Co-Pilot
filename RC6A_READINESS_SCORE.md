# RC-6A Readiness Score

Verification timestamp: 2026-06-09 15:30:13 +05:30

## Score

Score: **62 / 100**

Rating: **No-Go**

The score remains below 95 because the mandatory live certification gates failed.

## Gate Scores

| Category | Score | Result |
| --- | ---: | --- |
| Cluster and Helm availability | 15 / 20 | Helm revision 6 deployed, kind cluster alive; kubeconfig TLS trust defect remains |
| Deployment recreation | 15 / 15 | Deployments recreated ReplicaSets and pods after deletion |
| Pod readiness | 0 / 25 | 0/22 pods Ready |
| Service endpoints and reachability | 5 / 20 | Services and EndpointSlices exist, but no Ready/routable backends |
| Health, readiness, metrics | 0 / 10 | `/health`, `/ready`, and `/metrics` unreachable |
| Golden Path | 0 / 10 | Blocked before first live request |
| Evidence capture | 22 / 25 | Cluster snapshots, events, describes, logs/metrics/probe attempts captured; screenshots/traces unavailable because app never ran |

## Certification Rule Outcome

| Required for 95+ | Status |
| --- | --- |
| Pods Ready | Not met |
| Endpoints populated | Not met for usable Ready backends |
| Services reachable | Not met |
| Golden Path executes | Not met |

## Final Assessment

RC-6A is not production-ready in the current live kind state. The release should remain below 95 until the non-root image user issue is fixed and the Golden Path is successfully rerun.
