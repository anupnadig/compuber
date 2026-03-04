# Compuber — Product & Technical Proposal

> **"Uber for Compute"** — A distributed marketplace where everyday users rent out
> idle PCs and developers/companies run workloads on them.

---

## 1. Vision

Cloud compute is expensive and over-provisioned. At the same time, millions of
personal computers sit idle for 8–16 hours every day.

**Compuber** connects these two sides:

- **Providers** — people with capable PCs (especially GPUs) who earn credits by
  sharing spare compute during idle hours.
- **Consumers** — developers and companies who submit Docker-based workloads and
  pay only for what they use.

The marketplace handles discovery, matching, execution, real-time monitoring, and
results — with no manual coordination required on either side.

---

## 2. User Personas

| Persona | Who They Are | Primary Goal |
|---------|-------------|--------------|
| **Alex (Provider)** | Gamer / developer with a high-end PC (RTX 3090) sitting idle at night | Earn credits with zero effort during off-hours |
| **Sarah (Consumer — Individual)** | Data scientist at a startup | Run ML training jobs cheaply without waiting for cloud GPU queues |
| **DevCo (Consumer — Company)** | Engineering team needing burst compute | Offload batch processing, CI jobs, or rendering without long-term cloud commitments |

---

## 3. User Scenarios

### Provider Scenarios

---

**US-P1: Provider Onboarding**
> As Alex, I want to sign up and start renting out my PC.

```
1. Alex registers at Compuber → role: Provider
2. Downloads the Compuber Agent CLI (Windows / Mac / Linux)
3. Runs: compuber-agent init  →  prompted for API token  →  saved to agent-config.json
4. Runs: compuber-agent start
5. Agent detects hardware (CPU cores, RAM, GPU via nvidia-smi)
6. Agent registers with the marketplace → node appears Online in dashboard
```

---

**US-P2: Provider Sets Availability Window**
> As Alex, I only want to share my PC evenings and weekends.

```
1. Alex sets availability schedule in agent-config.json
   e.g., weekdays 8pm–8am, weekends all day
2. Agent checks schedule on each heartbeat cycle
3. Outside window → reports status: Offline  →  no jobs assigned
4. Inside window  → reports status: Online   →  eligible for job matching
```

---

**US-P3: Provider Monitors Activity**
> As Alex, I want to see which jobs ran on my machine.

```
1. Alex opens dashboard → Provider view
2. Sees job history: Docker image, duration, CPU/RAM/GPU usage, exit code
3. Sees current node status and real-time resource utilization
```

---

**US-P4: Provider Shuts Down Gracefully**
> As Alex, I need my PC back but don't want to kill a running job abruptly.

```
1. Alex runs: compuber-agent stop --graceful
2. Agent marks itself Offline  →  scheduler stops assigning new jobs
3. Waits for current job to finish (force-kills after 60s timeout)
4. Disconnects cleanly from marketplace
```

---

### Consumer Scenarios

---

**US-C1: Submit a CPU Docker Job**
> As Sarah, I want to run my data processing script on an available node.

```
1. Sarah POSTs /api/jobs:
   {
     "dockerImage": "myregistry/data-processor:latest",
     "dockerCommand": "python process.py --input /data/batch.csv",
     "requiredCpuCores": 4,
     "requiredRamGb": 8,
     "requiresGpu": false
   }
2. Gets back { jobId: "abc123", status: "Pending" }
3. Scheduler finds matching provider → assigns within seconds
4. Status transitions: Pending → Assigned → Running → Completed
5. Sarah retrieves logs and exit code
```

---

**US-C2: Submit a GPU ML Training Job**
> As Sarah, I need to fine-tune a PyTorch model but don't own a GPU.

```
1. Sarah POSTs /api/jobs with requiresGpu: true
2. Scheduler filters to providers where HasGpu = true and status = Online
3. Agent runs container with --gpus all flag (NVIDIA runtime)
4. Training logs stream back in real-time
5. Job completes → Sarah retrieves model output logs
```

---

**US-C3: Real-Time Log Streaming**
> As Sarah, I want to see live stdout as my job runs — not just poll for status.

```
1. Sarah's client connects to /hubs/jobs via SignalR
2. Subscribes to her jobId
3. As the agent sends log chunks → hub broadcasts them to Sarah's connection
4. When job ends → ReceiveJobCompleted(jobId, exitCode) event fires
```
*(Phase 2 feature — MVP uses REST polling)*

---

**US-C4: Cancel a Running Job**
> As Sarah, my training job is stuck in an infinite loop — kill it.

```
1. Sarah calls DELETE /api/jobs/abc123
2. API validates ownership
3. Marketplace pushes CancelJob("abc123") to provider agent via SignalR
4. Agent calls docker stop → container exits
5. Job status → Cancelled
```

---

**US-C5: No Provider Available — Job Queues**
> As Sarah, I submit a GPU job but no GPU provider is online right now.

```
1. Sarah submits job → status: Pending
2. Scheduler runs every 5s, finds no matching GPU provider → job stays Pending
3. Later: Alex's agent starts (evening), registers GPU node, sends heartbeat
4. Next scheduler cycle → job matched → Running
5. Sarah sees progress on her next poll
```

---

**US-C6: Provider Disconnects Mid-Job**
> Alex's PC loses power while Sarah's job is running.

```
1. Agent stops sending heartbeats
2. Marketplace detects missed heartbeats for >90s → marks node Offline
3. JobExecution → Failed  |  Job status → Failed ("Provider disconnected")
4. (Phase 2) Auto-retry: job re-queued as Pending and reassigned
```

---

**US-C7: Browse Job History**
> As DevCo, I want to audit all jobs run this month.

```
1. GET /api/jobs?page=1&pageSize=20&status=Completed&from=2026-03-01
2. Returns paginated list: jobId, dockerImage, status, duration, timestamps
```

---

## 4. System Architecture

### 4.1 High-Level Component Diagram

```mermaid
graph TD
    subgraph Consumers["Consumers (Developers / Companies)"]
        C1[REST Client / CLI]
        C2[Web Dashboard]
    end

    subgraph CloudAPI["☁️ Compuber Marketplace API (Azure App Service)"]
        Auth[AuthController]
        Jobs[JobsController]
        Providers[ProvidersController]
        Svc[Service Layer\nAuthService · JobService · ProviderService]
        Sched[SchedulerService\nBackgroundService\nRuns every 5s]
        Hub[AgentHub\nSignalR /hubs/agent]
        DB[(SQL Database\nEF Core)]

        Auth --> Svc
        Jobs --> Svc
        Providers --> Svc
        Svc --> DB
        Svc --> Sched
        Sched --> Hub
    end

    subgraph ProviderA["Provider Node A (Alex's PC — GPU)"]
        AgentA[Compuber Agent\n.NET cross-platform]
        DockerA[Docker Runtime\nnvidia-smi detected]
        AgentA --> DockerA
    end

    subgraph ProviderB["Provider Node B (CPU only)"]
        AgentB[Compuber Agent\n.NET cross-platform]
        DockerB[Docker Runtime]
        AgentB --> DockerB
    end

    C1 -- "HTTPS + JWT\nPOST /api/jobs\nGET /api/jobs/{id}" --> Jobs
    C2 -- "HTTPS + JWT" --> Jobs
    C1 -- "POST /api/auth/register\nPOST /api/auth/login" --> Auth

    Hub -- "WebSocket + JWT\nAssignJob · CancelJob" --> AgentA
    Hub -- "WebSocket + JWT\nAssignJob · CancelJob" --> AgentB
    AgentA -- "ReportProgress\nReportCompletion\nHeartbeat" --> Hub
    AgentB -- "ReportProgress\nReportCompletion\nHeartbeat" --> Hub
```

---

### 4.2 Job Lifecycle Sequence Diagram

```mermaid
sequenceDiagram
    actor Sarah as Consumer (Sarah)
    participant API as Marketplace API
    participant DB as Database
    participant Sched as SchedulerService
    participant Hub as AgentHub (SignalR)
    participant Agent as Provider Agent (Alex)
    participant Docker as Docker Runtime

    Sarah->>API: POST /api/jobs { dockerImage, requiresGpu: true }
    API->>DB: INSERT Job { status: Pending }
    API-->>Sarah: { jobId: "abc123", status: "Pending" }

    loop Every 5 seconds
        Sched->>DB: SELECT Pending jobs
        Sched->>DB: SELECT Online providers with HasGpu = true
        Sched->>DB: UPDATE Job status → Assigned
        Sched->>DB: INSERT JobExecution
        Sched->>Hub: Push AssignJob("abc123") to Alex's connection
    end

    Hub->>Agent: AssignJob(jobAssignment)
    Agent->>Docker: docker pull pytorch/pytorch:latest
    Agent->>Docker: docker run --gpus all --memory 16g python train.py
    Agent->>DB: (via API) status → Running

    loop Log streaming
        Docker-->>Agent: stdout/stderr chunks
        Agent->>Hub: ReportProgress("abc123", logChunk)
        Hub->>DB: Append logs to JobExecution
    end

    Docker-->>Agent: Container exits (exitCode: 0)
    Agent->>Hub: ReportCompletion("abc123", exitCode: 0)
    Hub->>DB: UPDATE Job status → Completed

    Sarah->>API: GET /api/jobs/abc123
    API-->>Sarah: { status: "Completed", exitCode: 0, logs: "..." }
```

---

### 4.3 Provider Agent State Machine

```mermaid
stateDiagram-v2
    [*] --> Starting : compuber-agent start

    Starting --> Registering : Read config\nDetect hardware
    Registering --> Online : POST /api/providers/register\nConnect to AgentHub

    Online --> Busy : AssignJob received
    Online --> Offline : Schedule window ends\nor agent stop

    Busy --> Online : Job completed / failed\nReportCompletion sent
    Busy --> Offline : --graceful stop\n(finish current job first)

    Offline --> Online : Schedule window starts
    Offline --> [*] : Agent process exits
```

---

### 4.4 Deployment Architecture (Azure)

```mermaid
graph LR
    subgraph Internet
        Consumer[Consumer\nREST / Dashboard]
        ProviderAgent[Provider Agents\nPersonal PCs]
    end

    subgraph Azure
        AppSvc[Azure App Service\nCompuber.Marketplace.Api\n.NET 10]
        SignalR[Azure SignalR Service\nReal-time hub routing]
        SQL[Azure SQL Database\nJobs · Providers · Users]
        KeyVault[Azure Key Vault\nSecrets · Connection strings]
    end

    Consumer -- "HTTPS" --> AppSvc
    ProviderAgent -- "HTTPS + WSS" --> AppSvc
    AppSvc <--> SignalR
    AppSvc <--> SQL
    AppSvc --> KeyVault
```

---

## 5. Solution Structure

```
/c/work/exp/compuber/
├── Compuber.sln
└── src/
    ├── Compuber.Marketplace.Api/     # Cloud-hosted ASP.NET Core Web API
    ├── Compuber.Agent/               # Cross-platform provider daemon (.NET console app)
    └── Compuber.Shared/              # Shared models, DTOs, enums (class library)
```

---

## 6. Data Models

### `User`
| Field | Type | Notes |
|-------|------|-------|
| Id | Guid | PK |
| Email | string | Unique |
| PasswordHash | string | BCrypt |
| Role | enum | Consumer / Provider / Both |
| CreatedAt | DateTime | |

### `ProviderNode`
| Field | Type | Notes |
|-------|------|-------|
| Id | Guid | PK |
| OwnerId | Guid | FK → User |
| Hostname | string | |
| OperatingSystem | string | Windows / macOS / Linux |
| CpuModel | string | |
| CpuCores | int | |
| RamGb | int | |
| HasGpu | bool | |
| GpuModel | string | nullable |
| GpuVramGb | int | nullable |
| Status | enum | Online / Offline / Busy |
| LastHeartbeat | DateTime | |
| AgentVersion | string | |

### `Job`
| Field | Type | Notes |
|-------|------|-------|
| Id | Guid | PK |
| ConsumerId | Guid | FK → User |
| DockerImage | string | e.g. pytorch/pytorch:latest |
| DockerCommand | string | command to run in container |
| EnvVarsJson | string | serialized key-value pairs |
| RequiredCpuCores | int | |
| RequiredRamGb | int | |
| RequiresGpu | bool | |
| Status | enum | Pending/Assigned/Running/Completed/Failed/Cancelled |
| SubmittedAt | DateTime | |
| StartedAt | DateTime? | |
| CompletedAt | DateTime? | |
| ExitCode | int? | |

### `JobExecution`
| Field | Type | Notes |
|-------|------|-------|
| Id | Guid | PK |
| JobId | Guid | FK → Job |
| ProviderNodeId | Guid | FK → ProviderNode |
| AssignedAt | DateTime | |
| StartedAt | DateTime? | |
| CompletedAt | DateTime? | |
| Status | enum | Assigned/Running/Completed/Failed |
| Logs | string | Aggregated stdout/stderr |

---

## 7. API Design

### Auth
```
POST /api/auth/register    { email, password, role }  →  { userId, token }
POST /api/auth/login       { email, password }         →  { token }
```

### Providers (Agent → API, JWT required)
```
POST   /api/providers/register    Register node + hardware capabilities
PUT    /api/providers/heartbeat   Report CPU%, RAM%, GPU% every 30s
PUT    /api/providers/status      { status: Online | Offline }
GET    /api/providers/me          Own node info + recent job executions
```

### Jobs (Consumer → API, JWT required)
```
POST   /api/jobs                  Submit a new job
GET    /api/jobs                  List my jobs (paginated, filterable)
GET    /api/jobs/{id}             Job status + logs + execution details
DELETE /api/jobs/{id}             Cancel a pending or running job
```

### SignalR Hub: `/hubs/agent`
Auth: JWT via query string `?access_token=<jwt>`

| Direction | Method | Payload |
|-----------|--------|---------|
| Server → Agent | `AssignJob` | `JobAssignmentDto` |
| Server → Agent | `CancelJob` | `jobId: string` |
| Agent → Server | `ReportProgress` | `jobId: string, logChunk: string` |
| Agent → Server | `ReportCompletion` | `jobId: string, exitCode: int` |

---

## 8. Provider Agent Design

Cross-platform .NET console app (`Compuber.Agent`).

**Key NuGet packages:**
- `Microsoft.AspNetCore.SignalR.Client` — connect to AgentHub
- `Docker.DotNet` — call Docker Engine API on localhost

**Startup sequence:**
1. Read `agent-config.json` (marketplaceUrl, apiToken, maxConcurrentJobs, schedule)
2. Detect hardware capabilities (CPU, RAM, GPU via `nvidia-smi`)
3. `POST /api/providers/register`
4. Connect to `/hubs/agent` via SignalR
5. Start heartbeat loop (every 30s)
6. Listen for `AssignJob` / `CancelJob` events

**Job execution sequence:**
1. Receive `AssignJob` → validate not already at max concurrent jobs
2. Pull Docker image via Docker.DotNet
3. Create container with CPU/memory limits; add `--gpus all` if GPU required
4. Start container; attach log stream
5. Forward log chunks to server via `ReportProgress` (every 1s or 4KB buffer)
6. On container exit → `ReportCompletion(jobId, exitCode)`
7. Remove container (cleanup)

**Graceful shutdown:**
- On SIGTERM / Ctrl-C: mark Offline, finish current job (or stop after timeout), disconnect

---

## 9. Scheduler Service

`SchedulerService : BackgroundService` — runs two loops:

**Job Matching Loop (every 5s):**
1. Fetch all `Pending` jobs, ordered by `SubmittedAt` (FIFO)
2. For each job: find `Online` providers meeting resource requirements
3. Score providers: prioritize highest available resources + most recent heartbeat
4. Assign best match: create `JobExecution`, set job/node status, push `AssignJob` via SignalR

**Heartbeat Timeout Loop (every 30s):**
1. Find `ProviderNode` records where `LastHeartbeat < now - 90s` and `Status != Offline`
2. Mark them `Offline`
3. For any `Running` jobs on those nodes → mark `Failed` with reason "Provider disconnected"

---

## 10. Security Considerations

| Concern | Mitigation |
|---------|-----------|
| Malicious Docker images running on provider machines | Docker resource limits (CPU, memory); network isolation (`--network none` by default); containers run as non-root user |
| Consumer accessing another consumer's jobs | JWT claims verified on every endpoint; ownership check before job read/cancel |
| Agent impersonation | Each provider authenticates with a JWT tied to their registered User account |
| Data exfiltration from provider | Docker network disabled by default; consumers must explicitly request network access (Phase 2 feature) |
| Agent token exposure | Tokens stored in `agent-config.json` with file permissions; recommend short-lived tokens + refresh (Phase 2) |

---

## 11. Technical Stack

| Component | Technology |
|-----------|-----------|
| API Framework | ASP.NET Core 10.0 Web API |
| Language | C# 12 |
| Real-time | SignalR (Azure SignalR Service in production) |
| ORM | Entity Framework Core 10.0 |
| Database (dev) | SQLite |
| Database (prod) | Azure SQL Server |
| Auth | JWT Bearer + BCrypt |
| Provider Agent | .NET 10 cross-platform console app |
| Container Runtime | Docker Engine (Docker.DotNet client) |
| GPU Support | NVIDIA Container Runtime (`--gpus all`) |
| Cloud Platform | Azure (App Service + Azure SQL + Azure SignalR) |
| API Docs | Swagger / OpenAPI (Swashbuckle) |

---

## 12. Phased Delivery Roadmap

### Phase 1 — MVP
- [ ] Solution scaffold (3 projects: Api, Agent, Shared)
- [ ] Auth: register, login, JWT
- [ ] Provider registration + heartbeat API
- [ ] Job submission + status API (REST polling)
- [ ] AgentHub (SignalR)
- [ ] SchedulerService (job matching + heartbeat timeout)
- [ ] Provider agent: register, heartbeat, receive job, run Docker container, report logs + exit code
- [ ] End-to-end test: submit `hello-world` Docker job → runs on local agent → logs returned

### Phase 2 — Production-Ready
- Resource-aware scheduler with priority queuing
- Real-time log streaming to consumers (`JobHub` — second SignalR hub)
- Auto-retry on provider disconnect
- Provider reliability score (track success/fail ratio)
- GPU-aware scheduling with VRAM requirements
- Web dashboard (consumer + provider views)
- Availability scheduling in agent (time windows)

### Phase 3 — Marketplace Features
- Credit/billing system (Stripe integration)
- Marketplace UI: browse available compute, pricing tiers
- Job output artifact upload (files from container → blob storage)
- Multi-container jobs (Docker Compose support)
- Security hardening: user namespace isolation, seccomp profiles, read-only filesystems

---

## 13. Local → Production Scaling Plan

### Stage 1: Local Development (Single Machine)

Goal: Get the full system running end-to-end on one developer machine.

```
localhost
├── Compuber.Marketplace.Api   (http://localhost:5000)
│   └── SQLite database        (compuber.db, auto-created)
├── Compuber.Agent             (runs as console app)
│   └── Docker Desktop         (must be running)
└── Test consumer              (curl / Postman / .http file)
```

- No cloud dependencies — purely local
- SQLite for the database (zero setup)
- SignalR runs in-process (no Azure SignalR needed)
- Docker Desktop on developer's machine acts as the "provider"
- Everything tested via Swagger UI at `http://localhost:5000/swagger`

**What to configure:**
```json
// appsettings.Development.json
{
  "ConnectionStrings": { "Default": "Data Source=compuber.db" },
  "JwtSettings": { "SecretKey": "dev-secret-32chars-minimum!!" },
  "SignalR": { "UseAzure": false }
}
```

```json
// agent-config.json (local)
{
  "MarketplaceUrl": "http://localhost:5000",
  "ApiToken": "<JWT from local login>",
  "MaxConcurrentJobs": 1
}
```

---

### Stage 2: Multi-Node Local Testing (LAN)

Goal: Test with multiple real provider machines on the same network.

```
Developer laptop  →  runs Marketplace API (http://192.168.x.x:5000)
Friend's PC       →  runs Compuber.Agent pointing to developer's IP
Another PC        →  runs Compuber.Agent (GPU machine)
Consumer client   →  submits jobs to the shared API
```

- Validates multi-provider matching and scheduling
- Tests GPU job routing to the right node
- Exposes networking issues (firewall, NAT) before cloud deployment
- Still uses SQLite or a local SQL Server Express instance

**What changes:**
- Bind API to `0.0.0.0` (not just localhost) in `launchSettings.json`
- Provider agents point `MarketplaceUrl` to the LAN IP

---

### Stage 3: Cloud MVP (Azure — Low Cost)

Goal: Real internet-accessible deployment with minimal spend.

```
Azure App Service (B1 — ~$13/month)
└── Compuber.Marketplace.Api (.NET 10 runtime)

Azure SQL Database (Basic tier — ~$5/month)
└── Production database with EF Core migrations

Azure SignalR Service (Free tier — 20 concurrent connections)
└── Scales SignalR beyond single App Service instance

Compuber.Agent
└── Still runs on providers' personal machines (no cloud cost)
```

**Migration steps from Stage 1 → Stage 3:**
1. Swap SQLite → Azure SQL: update connection string, run `dotnet ef database update`
2. Enable Azure SignalR: add `UseAzureSignalR()` in `Program.cs`, set connection string
3. Deploy API to App Service via `dotnet publish` + Azure CLI or GitHub Actions
4. Update `agent-config.json` on provider machines to point to production URL
5. Add HTTPS (App Service provides free TLS cert via Let's Encrypt)

```json
// appsettings.Production.json
{
  "ConnectionStrings": { "Default": "<Azure SQL connection string>" },
  "AzureSignalR": { "ConnectionString": "<Azure SignalR connection string>" },
  "JwtSettings": { "SecretKey": "<strong secret from Key Vault>" }
}
```

**Cost estimate (MVP):**

| Resource | Tier | Monthly Cost |
|----------|------|-------------|
| App Service | B1 | ~$13 |
| Azure SQL | Basic (2GB) | ~$5 |
| Azure SignalR | Free (20 connections) | $0 |
| **Total** | | **~$18/month** |

---

### Stage 4: Production Scale (Azure — Growth)

Goal: Handle 100s of concurrent providers and jobs.

```
Azure App Service Plan (P2v3, auto-scale 2–10 instances)
└── Marketplace API (stateless, scales horizontally)

Azure SQL Database (Standard S2 — 50 DTUs)
└── Handles concurrent reads/writes from multiple API instances

Azure SignalR Service (Standard — 1000 connections)
└── Routes SignalR messages across API instances

Azure Key Vault
└── JWT secrets, DB connection strings, SignalR keys

Azure Monitor + Application Insights
└── API latency, job success rates, provider uptime metrics

GitHub Actions CI/CD
└── Automated build, test, deploy on push to main
```

**Key architectural changes at scale:**

| Concern | Solution |
|---------|---------|
| Scheduler runs on multiple API instances (duplicate job assignments) | Use distributed lock (Azure SQL `sp_getapplock` or Redis) around scheduler loop |
| SignalR connections spread across API instances | Azure SignalR Service handles routing automatically |
| Database connection pool exhaustion | Use connection pooling; consider read replicas for status queries |
| Provider agent upgrades | Version field in `ProviderNode`; API returns `minAgentVersion`; agent self-updates |

---

### Stage 5: Full Production (Future)

- **Multi-region**: Deploy API to multiple Azure regions; route providers/consumers to nearest region
- **Kubernetes**: Migrate from App Service to AKS for fine-grained scaling and resource isolation
- **Event-driven scheduler**: Replace polling with Azure Service Bus; jobs trigger events instead of polling loop
- **Billing**: Stripe integration for consumer payments and provider payouts

---

## 14. End-to-End Verification Plan

1. Start `Compuber.Marketplace.Api` locally (SQLite)
2. Register a **consumer** user → get JWT
3. Register a **provider** user → get JWT → run `Compuber.Agent` with config
4. Agent registers node → appears Online via `GET /api/providers/me`
5. Consumer calls `POST /api/jobs` with `DockerImage: "hello-world"`, `requiresGpu: false`
6. Wait 5s → Scheduler assigns job to local agent
7. Agent pulls image, runs container, streams logs, reports completion
8. Consumer calls `GET /api/jobs/{id}` → `Status: Completed`, `ExitCode: 0`, logs visible
9. Repeat with `requiresGpu: true` → confirm GPU provider matching and `--gpus all` flag
