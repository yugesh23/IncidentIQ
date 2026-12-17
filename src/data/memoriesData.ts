import type { MemoryRecord, ReflectPattern } from '@/types/incident'

export const INITIAL_MEMORIES: MemoryRecord[] = [
  {
    id: 'MEM-201',
    incidentId: 'INC-0987',
    title: 'checkout-service pool exhaustion from unclosed promo validation transaction',
    serviceName: 'checkout-service',
    category: 'Database & Connection Pool',
    createdAt: '2026-11-18T11:42:00Z',
    verifiedOutcome:
      'Recovered within 14m after enabling PgBouncer 5000ms statement_timeout and rolling back v2.41.0 transaction scope bug.',
    confirmedRootCause:
      'Promo validation helper opened a manual DB transaction before calling an external HTTP discount service, holding connections open for 30s timeouts.',
    successfulActions: [
      'Terminated idle-in-transaction Postgres sessions older than 45s',
      'Applied 5000ms statement_timeout on checkout PgBouncer pool',
      'Rolled back release v2.41.0 to v2.40.8',
    ],
    failedAttempts: [
      'Doubling Hikari maxPoolSize from 20 to 40 initially worsened Postgres lock contention before rollback',
    ],
    lessonsLearned:
      'Never wrap outbound synchronous HTTP calls inside open SQL transaction scopes; enforce PgBouncer idle_in_transaction_session_timeout.',
    supportingEvidence: [
      'HikariPool-1 - Connection is not available, request timed out after 30001ms (active=20, idle=0, waiting=84)',
      'pg_stat_activity showed 19 sessions in state "idle in transaction" holding locks on promo_redemptions',
    ],
    relatedIncidentIds: ['INC-0987', 'INC-1041'],
    tags: ['pgbouncer', 'connection-pool', 'idle-in-transaction', 'checkout'],
    relevanceExampleLabel: 'High Match — Identical pool wait signature',
    isSimulated: true,
  },
  {
    id: 'MEM-202',
    incidentId: 'INC-0994',
    title: 'payments-gateway 502 surge during primary PSP EU-West TLS handshake degradation',
    serviceName: 'payments-gateway',
    category: 'External Dependency Outage',
    createdAt: '2026-11-24T19:15:00Z',
    verifiedOutcome:
      'Authorization success restored from 91.2% to 99.6% within 8m via PSP secondary route failover.',
    confirmedRootCause:
      'Primary PSP edge POP experienced TLS handshake stalls (>8s), causing synchronous worker thread exhaustion until circuit breaker tripped.',
    successfulActions: [
      'Activated weighted failover flag route_psp_secondary=100%',
      'Verified idempotency_key header preserved across retry workers',
    ],
    failedAttempts: [
      'Restarting payments-gateway pods cleared local threads briefly but re-saturated within 90 seconds',
    ],
    lessonsLearned:
      'Pod restarts do not resolve upstream PSP TLS hangs; trigger secondary PSP traffic shift immediately once handshake p95 exceeds 3s.',
    supportingEvidence: [
      'upstream connect error or disconnect/reset before headers. reset reason: connection timeout to psp-primary',
      'envoy_cluster_upstream_cx_connect_fail spiked to 142/min',
    ],
    relatedIncidentIds: ['INC-0994', 'INC-1042'],
    tags: ['payments', 'psp-failover', 'circuit-breaker', 'tls-timeout'],
    relevanceExampleLabel: 'High Match — Matching upstream PSP timeout pattern',
    isSimulated: true,
  },
  {
    id: 'MEM-203',
    incidentId: 'INC-1003',
    title: 'redis-session-cluster eviction storm caused by unbounded cart-preview keys',
    serviceName: 'redis-session-cluster',
    category: 'Caching & Memory Pressure',
    createdAt: '2026-11-29T08:30:00Z',
    verifiedOutcome:
      'Evictions stopped within 11m after restoring 30m TTL on cart:preview:* prefix and enabling singleflight coalescing.',
    confirmedRootCause:
      'A schema refactor omitted the TTL argument on cart:preview:* writes, consuming 98% of maxmemory and evicting active auth session tokens.',
    successfulActions: [
      'Deployed hotfix restoring 1800s TTL with +/- 120s jitter',
      'Applied targeted SCAN + EXPIRE script on cart:preview:* keys',
    ],
    failedAttempts: [
      'Scaling read replicas did not reduce primary memory pressure because writes and evictions occur on primary shards',
    ],
    lessonsLearned:
      'Enforce CI lint check requiring explicit TTL on all Redis SET calls; separate ephemeral cache clusters from session stores.',
    supportingEvidence: [
      'OOM command not allowed when used memory > maxmemory; evicted_keys=412/sec',
      'redis_memory_used_bytes == 100% of maxmemory across shard-02',
    ],
    relatedIncidentIds: ['INC-1003', 'INC-1040'],
    tags: ['redis', 'eviction', 'missing-ttl', 'session-cache'],
    relevanceExampleLabel: 'High Match — Same eviction & keyspace pattern',
    isSimulated: true,
  },
  {
    id: 'MEM-204',
    incidentId: 'INC-1012',
    title: 'telemetry-ingest-api OOMKilled under burst batch payload deserialization',
    serviceName: 'telemetry-ingest-api',
    category: 'Memory Leak & Runtime',
    createdAt: '2026-12-02T15:05:00Z',
    verifiedOutcome:
      'Stabilized heap footprint after enforcing 2MB per-request payload cap and streaming JSON parser.',
    confirmedRootCause:
      'Unbounded in-memory buffering of compressed multi-tenant telemetry batches caused RSS spike beyond 2Gi container limit.',
    successfulActions: [
      'Enabled 2MB max_request_body limit at API gateway',
      'Switched batch parser to streaming iterator',
    ],
    failedAttempts: [
      'Increasing JVM/Node heap flag without raising Kubernetes memory limit triggered immediate cgroup OOMKill',
    ],
    lessonsLearned:
      'Always align runtime heap ceilings below 75% of container cgroup memory limits and enforce ingress payload caps.',
    supportingEvidence: [
      'Last State: Terminated Reason: OOMKilled Exit Code: 137',
      'Heap used climbed linearly 48MB/min prior to pod restart',
    ],
    relatedIncidentIds: ['INC-1012'],
    tags: ['oomkilled', 'memory-pressure', 'streaming', 'ingest'],
    relevanceExampleLabel: 'Moderate Match — Runtime memory saturation pattern',
    isSimulated: true,
  },
  {
    id: 'MEM-205',
    incidentId: 'INC-1019',
    title: 'vpc-internal-dns EAI_AGAIN spikes from ndots:5 search path amplification',
    serviceName: 'vpc-internal-dns',
    category: 'Networking & DNS',
    createdAt: '2026-12-06T06:20:00Z',
    verifiedOutcome:
      'DNS p99 dropped from 640ms to 3.8ms after enabling NodeLocal DNSCache and trailing dot FQDNs.',
    confirmedRootCause:
      'New microservice pods defaulted to ndots:5, multiplying every external API lookup by 5 internal search-domain queries and saturating CoreDNS UDP conntrack.',
    successfulActions: [
      'Rolled out ndots:2 in pod dnsConfig for high-QPS services',
      'Scaled CoreDNS HPA minReplicas from 3 to 6',
    ],
    failedAttempts: [
      'Restarting application pods briefly masked the issue before conntrack table refilled',
    ],
    lessonsLearned:
      'Audit pod dnsConfig ndots settings in Helm base charts for services making frequent external DNS lookups.',
    supportingEvidence: [
      'Error: getaddrinfo EAI_AGAIN api.shipping-carrier.internal',
      'CoreDNS udp_conntrack_drops > 280/sec on worker-pool-b',
    ],
    relatedIncidentIds: ['INC-1019'],
    tags: ['dns', 'coredns', 'ndots', 'conntrack'],
    relevanceExampleLabel: 'Moderate Match — Network lookup saturation',
    isSimulated: true,
  },
  {
    id: 'MEM-206',
    incidentId: 'INC-1028',
    title: 'auth-token-service 429 cascade after mobile client retry loop without backoff',
    serviceName: 'auth-token-service',
    category: 'Rate Limiting & Traffic',
    createdAt: '2026-12-10T13:50:00Z',
    verifiedOutcome:
      'Token refresh latency normalized within 9m after adjusting burst token bucket and deploying client jitter hotfix.',
    confirmedRootCause:
      'Mobile app v5.12 retried expired refresh tokens immediately in a tight loop, triggering edge 429 rate-limiters and amplifying traffic 7x.',
    successfulActions: [
      'Applied temporary per-tenant burst allowance on /oauth/token',
      'Shipped server-side Retry-After header enforcement and blocked broken client build <5.12.1',
    ],
    failedAttempts: [
      'Disabling rate limits globally caused downstream KMS signing queue overload',
    ],
    lessonsLearned:
      'Never disable edge rate limiting globally during retry storms; use Retry-After headers and targeted client-version throttling.',
    supportingEvidence: [
      'HTTP 429 Too Many Requests on POST /oauth/token (client_version=5.12.0)',
      'Request rate jumped from 1.4k RPS to 9.8k RPS in 90 seconds',
    ],
    relatedIncidentIds: ['INC-1028'],
    tags: ['rate-limit', '429', 'retry-storm', 'auth'],
    relevanceExampleLabel: 'Moderate Match — Traffic amplification signature',
    isSimulated: true,
  },
]

export const INITIAL_REFLECT_PATTERNS: ReflectPattern[] = [
  {
    id: 'PAT-01',
    patternTitle: 'External I/O Inside Open Database Transactions',
    serviceName: 'checkout-service',
    occurrences: 3,
    summary:
      'Across 3 historical incidents, connection pool exhaustion occurred not because Postgres was slow, but because application threads held DB connections open while awaiting slow external HTTP responses.',
    recurringSignals: [
      'HikariPool / PgBouncer active == maxPoolSize while Postgres CPU < 35%',
      'pg_stat_activity shows high count of "idle in transaction" sessions',
    ],
    recommendedPrevention:
      'Enforce idle_in_transaction_session_timeout = 5000ms and lint for network calls inside @Transactional blocks.',
    linkedMemoryIds: ['MEM-201'],
  },
  {
    id: 'PAT-02',
    patternTitle: 'Pod Restarts Ineffective for Upstream Dependency Saturation',
    serviceName: 'payments-gateway',
    occurrences: 4,
    summary:
      'Restarting application pods during upstream PSP or DNS degradation temporarily clears thread queues for 60–90 seconds before immediate re-saturation.',
    recurringSignals: [
      'Upstream connect/TLS timeout errors > 50/min',
      'Healthy pod CPU/Memory prior to worker thread exhaustion',
    ],
    recommendedPrevention:
      'Prioritize circuit breaker verification and traffic failover over pod restarts when upstream connect timeouts dominate.',
    linkedMemoryIds: ['MEM-202', 'MEM-205'],
  },
  {
    id: 'PAT-03',
    patternTitle: 'Shared Cache Clusters Amplifying Ephemeral Key Bugs',
    serviceName: 'redis-session-cluster',
    occurrences: 2,
    summary:
      'Missing TTLs on non-critical preview keys triggered LRU eviction of critical user session tokens because both shared the same Redis keyspace.',
    recurringSignals: [
      'redis_evicted_keys_per_sec spike paired with sudden 401 auth errors',
    ],
    recommendedPrevention:
      'Isolate session persistence from best-effort application caches and enforce TTL assertions in CI.',
    linkedMemoryIds: ['MEM-203'],
  },
]
