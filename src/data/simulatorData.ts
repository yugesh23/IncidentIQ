import type { SimulatorScenario } from '@/types/incident'

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'sim-db-pool',
    title: 'Database connection pool exhaustion',
    serviceId: 'svc-checkout',
    serviceName: 'checkout-service',
    severity: 'P1',
    businessImpact: 'Checkout submissions timing out at 30s; ~14% order creation drop.',
    description:
      'Simulates HikariPool / PgBouncer saturation where application threads hold transactions open across slow external calls.',
    baseLogs: [
      {
        id: 'sl-db-1',
        timestamp: '20:41:02Z',
        level: 'ERROR',
        source: 'checkout-service-pod-3',
        message:
          'SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 30000ms (active=20, idle=0, waiting=92)',
      },
      {
        id: 'sl-db-2',
        timestamp: '20:41:09Z',
        level: 'WARN',
        source: 'postgres-orders-primary',
        message: 'pg_stat_activity: 19 sessions in state "idle in transaction" > 20s',
      },
    ],
    variantLogs: [
      {
        id: 'sl-db-v1',
        timestamp: '20:44:12Z',
        level: 'ERROR',
        source: 'checkout-service-pod-9',
        message:
          'PgBouncer client_login_timeout: wait queue depth=134 on pool checkout_rw (DB CPU 31%)',
      },
      {
        id: 'sl-db-v2',
        timestamp: '20:44:18Z',
        level: 'WARN',
        source: 'tax-calculation-client',
        message: 'Outbound HTTP POST /v2/tax/quote timed out at 25000ms inside orderTx',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 110, errorRatePct: 0.1, cpuPct: 31, saturationPct: 35 },
      { time: 'T-5m', latencyMs: 890, errorRatePct: 3.8, cpuPct: 36, saturationPct: 86 },
      { time: 'T-0m', latencyMs: 2650, errorRatePct: 14.2, cpuPct: 39, saturationPct: 100 },
    ],
    potentialRootCause:
      'Long-running synchronous external HTTP call executed inside an open Postgres transaction, starving HikariPool connections.',
    diagnosticFindings: [
      'Postgres CPU remains under 40%, ruling out raw database compute bottleneck.',
      '19 active sessions are blocked in "idle in transaction" holding row locks.',
      'Historical memory MEM-201 shows doubling app pool size worsens lock contention.',
    ],
    resolutionActions: [
      {
        id: 'act-db-timeout',
        label: 'Apply PgBouncer 5000ms idle-in-transaction timeout & reap stale PIDs',
        description: 'Releases leaked transaction handles safely at the pooler layer.',
        outcomeEffect: 'Pool wait queue drains to 0 within 90s; error rate drops below 0.2%.',
        isEffective: true,
      },
      {
        id: 'act-db-scale-pool',
        label: 'Double HikariPool maxPoolSize across all pods (Ineffective)',
        description: 'Increases concurrent Postgres backend connections without fixing leak.',
        outcomeEffect: 'Lock contention intensifies and Postgres max_connections warning triggers.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-201',
    variationNotes:
      'Variant mode shifts the symptom from HikariPool timeout to PgBouncer wait queue + tax-client timeout inside orderTx.',
  },
  {
    id: 'sim-payment-outage',
    title: 'Payment API outage',
    serviceId: 'svc-payments',
    serviceName: 'payments-gateway',
    severity: 'P1',
    businessImpact: 'Card payment authorizations failing with 502/504 across EU-West.',
    description:
      'Simulates upstream PSP TLS handshake degradation exhausting synchronous payment worker threads.',
    baseLogs: [
      {
        id: 'sl-pay-1',
        timestamp: '20:42:01Z',
        level: 'ERROR',
        source: 'envoy-ingress',
        message: 'upstream connect error or disconnect/reset before headers: connection timeout psp-primary:443',
      },
    ],
    variantLogs: [
      {
        id: 'sl-pay-v1',
        timestamp: '20:45:01Z',
        level: 'ERROR',
        source: 'payments-gateway',
        message: 'HTTP 504 Gateway Timeout from psp-primary /v1/authorize (TLS handshake 9120ms)',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 185, errorRatePct: 0.2, cpuPct: 35, saturationPct: 30 },
      { time: 'T-5m', latencyMs: 1120, errorRatePct: 6.1, cpuPct: 58, saturationPct: 84 },
      { time: 'T-0m', latencyMs: 2400, errorRatePct: 18.5, cpuPct: 72, saturationPct: 98 },
    ],
    potentialRootCause: 'Primary PSP edge TLS handshake stall saturating gateway worker threads.',
    diagnosticFindings: [
      'US-East PSP route latency normal (190ms), isolating issue to EU-West PSP POP.',
      'MEM-202 confirms pod restarts provide only ~90s temporary relief.',
    ],
    resolutionActions: [
      {
        id: 'act-pay-failover',
        label: 'Shift EU-West traffic to secondary PSP with strict idempotency keys',
        description: 'Activates secondary processor routing weight 100%.',
        outcomeEffect: 'Authorization success recovers to 99.6% within 2 minutes.',
        isEffective: true,
      },
      {
        id: 'act-pay-restart',
        label: 'Rolling restart payments-gateway pods (Ineffective)',
        description: 'Flushes local worker queues without addressing upstream TLS stall.',
        outcomeEffect: 'Threads re-saturate within 60 seconds after restart.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-202',
    variationNotes: 'Variant mode reports HTTP 504 Gateway Timeout with 9.1s TLS handshake timings.',
  },
  {
    id: 'sim-high-cpu',
    title: 'High CPU utilization',
    serviceId: 'svc-search',
    serviceName: 'catalog-search-worker',
    severity: 'P2',
    businessImpact: 'Search p95 latency degraded from 85ms to 920ms.',
    description:
      'Simulates catastrophic regex backtracking on unescaped user query tokens pinning worker CPU cores at 99%.',
    baseLogs: [
      {
        id: 'sl-cpu-1',
        timestamp: '20:40:15Z',
        level: 'WARN',
        source: 'catalog-search-worker',
        message: 'CPU throttling 98.7% on worker-04; event loop lag 1840ms in tokenizeQuery()',
      },
    ],
    variantLogs: [
      {
        id: 'sl-cpu-v1',
        timestamp: '20:43:22Z',
        level: 'ERROR',
        source: 'catalog-search-worker',
        message: 'Liveness probe timeout on pod catalog-search-7f9c: CPUcfs quota exhausted',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 82, errorRatePct: 0.1, cpuPct: 34, saturationPct: 35 },
      { time: 'T-5m', latencyMs: 490, errorRatePct: 0.8, cpuPct: 91, saturationPct: 89 },
      { time: 'T-0m', latencyMs: 920, errorRatePct: 2.1, cpuPct: 99, saturationPct: 99 },
    ],
    potentialRootCause: 'Nested quantifier regex evaluation in search query sanitizer causing ReDoS CPU saturation.',
    diagnosticFindings: [
      'Flamegraph hot frame concentrated 94% in QueryParser.normalizePattern.',
      'Traffic RPS unchanged (+3%), confirming per-request CPU complexity regression.',
    ],
    resolutionActions: [
      {
        id: 'act-cpu-safe-parser',
        label: 'Enable linear-time RE2 sanitizer flag & cap query length to 128 chars',
        description: 'Switches regex engine to bounded linear-time evaluation.',
        outcomeEffect: 'CPU drops from 99% to 32%; search latency returns to 85ms.',
        isEffective: true,
      },
      {
        id: 'act-cpu-hpa',
        label: 'Scale replicas only without fixing query parser (Partial/Ineffective)',
        description: 'Adds pods that also get pinned by long backtracking queries.',
        outcomeEffect: 'New pods saturate on repeated pathological queries.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-204',
    variationNotes: 'Variant triggers Kubernetes CFS CPU quota exhaustion and liveness probe timeouts.',
  },
  {
    id: 'sim-memory-leak',
    title: 'Application memory leak',
    serviceId: 'svc-ingest',
    serviceName: 'telemetry-ingest-api',
    severity: 'P2',
    businessImpact: 'Rolling OOMKills delaying telemetry span ingestion by 10+ minutes.',
    description: 'Simulates unbounded in-memory batch buffering culminating in cgroup OOMKill exit 137.',
    baseLogs: [
      {
        id: 'sl-mem-1',
        timestamp: '20:39:40Z',
        level: 'ERROR',
        source: 'kubelet-node-08',
        message: 'telemetry-ingest-api OOMKilled (Exit Code 137) RSS=2048Mi/2048Mi',
      },
    ],
    variantLogs: [
      {
        id: 'sl-mem-v1',
        timestamp: '20:42:55Z',
        level: 'WARN',
        source: 'telemetry-ingest-api',
        message: 'GC pause time 4.2s; old-gen heap occupancy 94% during compressed replay',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 55, errorRatePct: 0.1, cpuPct: 44, saturationPct: 68 },
      { time: 'T-5m', latencyMs: 210, errorRatePct: 1.4, cpuPct: 67, saturationPct: 91 },
      { time: 'T-0m', latencyMs: 680, errorRatePct: 5.5, cpuPct: 79, saturationPct: 100 },
    ],
    potentialRootCause: 'Unbounded buffering of decompressed batch payloads in heap memory.',
    diagnosticFindings: [
      'RSS climbs monotonically 45MB/min until container limit triggers exit 137.',
      'MEM-204 shows raising heap limit alone without cgroup headroom causes faster OOMKills.',
    ],
    resolutionActions: [
      {
        id: 'act-mem-stream',
        label: 'Enable streaming batch iterator & 2MB max_request_body cap',
        description: 'Processes spans incrementally with bounded memory buffers.',
        outcomeEffect: 'Heap stabilizes at 42% of container limit with zero OOMKills.',
        isEffective: true,
      },
      {
        id: 'act-mem-heap',
        label: 'Increase runtime heap flag without raising cgroup limit (Ineffective)',
        description: 'Leaves insufficient off-heap OS buffer space inside 2Gi container.',
        outcomeEffect: 'Pod OOMKills faster during next batch burst.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-204',
    variationNotes: 'Variant emphasizes GC pause spikes and old-gen occupancy prior to OOMKill.',
  },
  {
    id: 'sim-failed-deploy',
    title: 'Failed deployment',
    serviceId: 'svc-checkout',
    serviceName: 'checkout-service',
    severity: 'P1',
    businessImpact: 'Canary pods failing readiness checks; 25% of checkout traffic hitting 503.',
    description:
      'Simulates a release referencing a missing ConfigMap environment key causing CrashLoopBackOff.',
    baseLogs: [
      {
        id: 'sl-dep-1',
        timestamp: '20:40:00Z',
        level: 'ERROR',
        source: 'checkout-service-canary',
        message: 'FATAL: Required env var TAX_SIGNING_SECRET is undefined; exiting with code 1',
      },
    ],
    variantLogs: [
      {
        id: 'sl-dep-v1',
        timestamp: '20:43:10Z',
        level: 'ERROR',
        source: 'k8s-rollout-controller',
        message: 'Readiness probe failed on checkout-service v2.51.0: HTTP 500 /healthz',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 118, errorRatePct: 0.1, cpuPct: 33, saturationPct: 38 },
      { time: 'T-5m', latencyMs: 240, errorRatePct: 9.2, cpuPct: 28, saturationPct: 60 },
      { time: 'T-0m', latencyMs: 410, errorRatePct: 24.0, cpuPct: 22, saturationPct: 75 },
    ],
    potentialRootCause: 'Release v2.51.0 introduced mandatory TAX_SIGNING_SECRET key omitted from production ConfigMap.',
    diagnosticFindings: [
      'Error rate jumped within 90 seconds of v2.51.0 canary rollout.',
      'Previous revision v2.50.4 has zero schema incompatibility.',
    ],
    resolutionActions: [
      {
        id: 'act-dep-rollback',
        label: 'Freeze rollout and roll back to verified revision v2.50.4',
        description: 'Restores stable container image immediately.',
        outcomeEffect: 'All pods pass readiness probes; error rate returns to 0.1%.',
        isEffective: true,
      },
      {
        id: 'act-dep-continue',
        label: 'Promote canary to 100% assuming transient startup race (Ineffective)',
        description: 'Spreads missing config crash across all production pods.',
        outcomeEffect: 'Full service outage (100% 503 errors).',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-201',
    variationNotes: 'Variant triggers /healthz HTTP 500 readiness failures instead of immediate process exit.',
  },
  {
    id: 'sim-dns-failure',
    title: 'DNS resolution failure',
    serviceId: 'svc-dns',
    serviceName: 'vpc-internal-dns',
    severity: 'P1',
    businessImpact: 'Cross-service API calls failing with EAI_AGAIN across 3 namespaces.',
    description: 'Simulates CoreDNS UDP conntrack saturation from ndots:5 search path amplification.',
    baseLogs: [
      {
        id: 'sl-dns-1',
        timestamp: '20:41:30Z',
        level: 'ERROR',
        source: 'checkout-service',
        message: 'Error: getaddrinfo EAI_AGAIN payments-gateway.prod.svc.cluster.local',
      },
    ],
    variantLogs: [
      {
        id: 'sl-dns-v1',
        timestamp: '20:44:05Z',
        level: 'WARN',
        source: 'coredns-node-02',
        message: 'udp_conntrack_drops=340/sec; upstream resolver latency 780ms',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 4, errorRatePct: 0.01, cpuPct: 20, saturationPct: 30 },
      { time: 'T-5m', latencyMs: 320, errorRatePct: 3.4, cpuPct: 76, saturationPct: 88 },
      { time: 'T-0m', latencyMs: 740, errorRatePct: 9.8, cpuPct: 94, saturationPct: 99 },
    ],
    potentialRootCause: 'ndots:5 DNS search amplification saturating CoreDNS pods and node UDP conntrack tables.',
    diagnosticFindings: [
      'MEM-205 documented identical EAI_AGAIN signature resolved via ndots:2 and CoreDNS scaling.',
    ],
    resolutionActions: [
      {
        id: 'act-dns-scale',
        label: 'Scale CoreDNS replicas to 6 & apply ndots:2 dnsConfig override',
        description: 'Reduces search domain fan-out by 75% and adds resolver capacity.',
        outcomeEffect: 'DNS p99 latency drops from 740ms to 4ms; EAI_AGAIN drops to 0.',
        isEffective: true,
      },
      {
        id: 'act-dns-restart',
        label: 'Restart all CoreDNS pods simultaneously (Ineffective)',
        description: 'Drops active DNS resolver capacity during spike.',
        outcomeEffect: 'Causes brief cluster-wide name resolution blackout.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-205',
    variationNotes: 'Variant surfaces node-level udp_conntrack_drops alongside upstream resolver latency.',
  },
  {
    id: 'sim-rate-limit',
    title: 'API rate limit exceeded',
    serviceId: 'svc-auth',
    serviceName: 'auth-token-service',
    severity: 'P2',
    businessImpact: 'Token refresh failures for mobile users; edge 429 rate climbing.',
    description: 'Simulates a client retry storm triggering edge rate limiters on /oauth/token.',
    baseLogs: [
      {
        id: 'sl-rl-1',
        timestamp: '20:40:44Z',
        level: 'ERROR',
        source: 'api-gateway-edge',
        message: 'HTTP 429 Too Many Requests on POST /oauth/token (client_version=5.14.0, rps=8900)',
      },
    ],
    variantLogs: [
      {
        id: 'sl-rl-v1',
        timestamp: '20:43:44Z',
        level: 'WARN',
        source: 'auth-token-service',
        message: 'KMS signing queue depth=410; burst originating from ASN mobile carrier pool',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 24, errorRatePct: 0.04, cpuPct: 26, saturationPct: 30 },
      { time: 'T-5m', latencyMs: 110, errorRatePct: 2.2, cpuPct: 61, saturationPct: 79 },
      { time: 'T-0m', latencyMs: 310, errorRatePct: 6.4, cpuPct: 84, saturationPct: 95 },
    ],
    potentialRootCause: 'Tight retry loop without exponential backoff in mobile client v5.14.0.',
    diagnosticFindings: [
      'MEM-206 warns against globally disabling edge rate limiting during retry storms.',
      '91% of excess traffic originates from client_version=5.14.0.',
    ],
    resolutionActions: [
      {
        id: 'act-rl-targeted',
        label: 'Enforce Retry-After: 30 header & isolate client_version=5.14.0 bucket',
        description: 'Protects KMS signing capacity while keeping healthy clients unthrottled.',
        outcomeEffect: 'Traffic normalizes to 1.5k RPS; legitimate auth success recovers to 99.9%.',
        isEffective: true,
      },
      {
        id: 'act-rl-disable',
        label: 'Disable edge rate limiter globally (Ineffective)',
        description: 'Exposes downstream KMS signing proxy to full 8.9k RPS flood.',
        outcomeEffect: 'KMS queue saturates, causing full authentication outage.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-206',
    variationNotes: 'Variant highlights downstream KMS signing queue pressure.',
  },
  {
    id: 'sim-redis-down',
    title: 'Redis cache unavailable',
    serviceId: 'svc-redis',
    serviceName: 'redis-session-cluster',
    severity: 'P1',
    businessImpact: 'Session lookups falling back to Postgres; DB read load 4x above baseline.',
    description: 'Simulates primary Redis shard unreachable with cache stampede threatening origin DB.',
    baseLogs: [
      {
        id: 'sl-red-1',
        timestamp: '20:41:10Z',
        level: 'ERROR',
        source: 'checkout-service',
        message: 'RedisConnectionFailureException: CLUSTERDOWN Hash slot not served on shard-01',
      },
    ],
    variantLogs: [
      {
        id: 'sl-red-v1',
        timestamp: '20:44:10Z',
        level: 'WARN',
        source: 'redis-sentinel',
        message: '+odown master shard-01; replica promotion pending quorum',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 12, errorRatePct: 0.05, cpuPct: 25, saturationPct: 40 },
      { time: 'T-5m', latencyMs: 190, errorRatePct: 3.1, cpuPct: 68, saturationPct: 86 },
      { time: 'T-0m', latencyMs: 540, errorRatePct: 7.9, cpuPct: 82, saturationPct: 97 },
    ],
    potentialRootCause: 'Primary shard-01 node failure combined with unthrottled origin fallback stampede.',
    diagnosticFindings: [
      'MEM-203 emphasizes enabling request coalescing / stale-while-revalidate during cache disruption.',
    ],
    resolutionActions: [
      {
        id: 'act-red-failover',
        label: 'Promote healthy replica & enable singleflight request coalescing',
        description: 'Restores cluster slot coverage and shields Postgres from stampede.',
        outcomeEffect: 'Cluster slots recover; origin DB read QPS returns to baseline.',
        isEffective: true,
      },
      {
        id: 'act-red-flush',
        label: 'Execute FLUSHALL across remaining shards (Ineffective)',
        description: 'Wipes active session tokens across healthy shards.',
        outcomeEffect: 'Forces 100% user logout and worsens DB stampede.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-203',
    variationNotes: 'Variant triggers Sentinel quorum master-down transition logs.',
  },
  {
    id: 'sim-auth-fail',
    title: 'Authentication service failure',
    serviceId: 'svc-auth',
    serviceName: 'auth-token-service',
    severity: 'P1',
    businessImpact: 'New logins and JWT validations failing with 500 Internal Server Error.',
    description: 'Simulates expired JWKS signing key cache mismatch after automated KMS rotation.',
    baseLogs: [
      {
        id: 'sl-auth-1',
        timestamp: '20:40:55Z',
        level: 'ERROR',
        source: 'auth-token-service',
        message: 'JWTVerificationException: Key ID kid=kms-2026-12 not found in local JWKS cache',
      },
    ],
    variantLogs: [
      {
        id: 'sl-auth-v1',
        timestamp: '20:43:55Z',
        level: 'ERROR',
        source: 'api-gateway',
        message: 'Token introspection failed: invalid_signature on newly minted access tokens',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 22, errorRatePct: 0.02, cpuPct: 24, saturationPct: 26 },
      { time: 'T-5m', latencyMs: 48, errorRatePct: 11.4, cpuPct: 35, saturationPct: 48 },
      { time: 'T-0m', latencyMs: 65, errorRatePct: 22.8, cpuPct: 41, saturationPct: 55 },
    ],
    potentialRootCause: 'Edge gateway JWKS cache TTL (24h) stale after KMS signing key rotation.',
    diagnosticFindings: [
      'Newly minted tokens reference kid=kms-2026-12 while gateway holds previous keyset.',
    ],
    resolutionActions: [
      {
        id: 'act-auth-jwks',
        label: 'Trigger immediate JWKS cache refresh & lower cache TTL to 300s',
        description: 'Publishes active public keyset to gateway verifiers immediately.',
        outcomeEffect: 'JWT verification success returns to 99.98% within 45 seconds.',
        isEffective: true,
      },
      {
        id: 'act-auth-disable-sig',
        label: 'Bypass JWT signature check at edge gateway (Unsafe/Rejected)',
        description: 'Creates critical security vulnerability.',
        outcomeEffect: 'Blocked by safety guardrails.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-206',
    variationNotes: 'Variant reports invalid_signature errors at API gateway introspection layer.',
  },
  {
    id: 'sim-net-latency',
    title: 'Network latency spike',
    serviceId: 'svc-checkout',
    serviceName: 'checkout-service',
    severity: 'P2',
    businessImpact: 'Cross-AZ checkout-to-payments latency jumped from 14ms to 620ms.',
    description: 'Simulates degraded cross-AZ mesh routing causing TCP retransmissions and p99 spikes.',
    baseLogs: [
      {
        id: 'sl-net-1',
        timestamp: '20:41:40Z',
        level: 'WARN',
        source: 'istio-proxy-az-b',
        message: 'TCP retransmission rate 6.8% on cross-AZ traffic az-b -> az-c (rtt=612ms)',
      },
    ],
    variantLogs: [
      {
        id: 'sl-net-v1',
        timestamp: '20:44:40Z',
        level: 'WARN',
        source: 'checkout-service',
        message: 'gRPC DEADLINE_EXCEEDED calling payments-gateway in remote availability zone az-c',
      },
    ],
    metrics: [
      { time: 'T-10m', latencyMs: 120, errorRatePct: 0.1, cpuPct: 33, saturationPct: 36 },
      { time: 'T-5m', latencyMs: 480, errorRatePct: 1.5, cpuPct: 37, saturationPct: 62 },
      { time: 'T-0m', latencyMs: 790, errorRatePct: 4.3, cpuPct: 40, saturationPct: 79 },
    ],
    potentialRootCause: 'Packet loss on az-b to az-c inter-zone link amplified by non-locality-aware service mesh routing.',
    diagnosticFindings: [
      'Intra-AZ calls inside az-a and az-c remain at 11ms p99.',
    ],
    resolutionActions: [
      {
        id: 'act-net-locality',
        label: 'Enable strict Envoy locality-weighted load balancing & drain az-b',
        description: 'Keeps checkout -> payments calls within healthy local AZs.',
        outcomeEffect: 'Cross-service p99 latency drops from 790ms to 130ms.',
        isEffective: true,
      },
      {
        id: 'act-net-retry',
        label: 'Increase gRPC client retry count from 2 to 8 (Ineffective)',
        description: 'Amplifies packet congestion across the degraded link.',
        outcomeEffect: 'Congestion worsens and latency climbs above 1.4s.',
        isEffective: false,
      },
    ],
    relatedMemoryId: 'MEM-205',
    variationNotes: 'Variant surfaces gRPC DEADLINE_EXCEEDED across remote availability zones.',
  },
]
