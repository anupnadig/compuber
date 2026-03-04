# ⚡ Compuber — Distributed Compute Marketplace

> **"Uber for Compute"** — Rent out your idle PC and earn credits. Run Docker workloads on a global network of personal machines.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-latest-black)](https://ui.shadcn.com)

---

## 📌 What is Compuber?

Compuber connects two sides of an underutilised market:

| Side | Who | What they do |
|------|-----|-------------|
| **Provider** | Regular PC owners | Rent out idle CPU/GPU when not in use, earn credits |
| **Consumer** | Developers & companies | Submit Docker-based workloads, pay only for what they run |
| **Service Owner** | Platform admin | Monitor the marketplace, all nodes, and all jobs |

Think AWS Spot Instances — but powered by people's personal computers instead of data centres.

---

## 🎯 This Repository

This repo contains a **fully interactive UI prototype** built to showcase the Compuber concept.

- Three role-based dashboards (Provider · Consumer · Admin)
- Live job simulation — submit a job and watch it progress end-to-end
- All state is in-memory — no backend required to run the demo

> See [`PROPOSAL.md`](./PROPOSAL.md) for the full product & technical proposal including architecture diagrams, data models, API design, and the local → production scaling plan.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Run locally

```bash
# Clone the repo
git clone https://github.com/anupnadig/compuber.git
cd compuber

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗺️ How the Demo Works

1. **Start at the landing page** — pick a role to explore.

2. **As Consumer** — click **Submit Job**, choose a preset (e.g. PyTorch ML Training) or enter a custom Docker image, and submit.

3. **Watch the job lifecycle** — status automatically transitions:
   ```
   Pending → Assigned → Running → Completed
   ```
   Logs stream in real-time in the terminal view.

4. **Switch to Provider** — see the job appear on your node with live CPU/RAM/GPU meters.

5. **Switch to Admin** — get a system-wide view of all nodes, jobs, and metrics.

> All data is in-memory. Refresh the page to reset to the initial demo state.

---

## 🏗️ Project Structure

```
compuber/
├── app/
│   ├── page.tsx              # Landing page / role selector
│   ├── consumer/page.tsx     # Consumer dashboard
│   ├── provider/page.tsx     # Provider dashboard
│   └── admin/page.tsx        # Admin / service owner dashboard
├── components/
│   ├── layout/Navbar.tsx     # Role-switcher navigation bar
│   ├── shared/StatusBadge.tsx
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── store.tsx             # React Context + useReducer global state
│   ├── mock-data.ts          # Seed data (nodes, jobs)
│   └── utils.ts
├── types/
│   └── index.ts              # TypeScript types
└── PROPOSAL.md               # Full product & technical proposal
```

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 |
| Components | shadcn/ui |
| Icons | Lucide React |
| State | React Context + useReducer |
| Simulation | setTimeout-based job lifecycle engine |

---

## 📋 Full Technical Proposal

The [`PROPOSAL.md`](./PROPOSAL.md) covers the complete vision for building Compuber as a real system:

- **Architecture diagrams** (Mermaid — component, sequence, state machine, deployment)
- **Data models** — User, ProviderNode, Job, JobExecution
- **API design** — REST endpoints + SignalR hub for real-time agent communication
- **Provider Agent design** — cross-platform .NET daemon using Docker.DotNet
- **Scheduler service** — job matching + heartbeat timeout detection
- **Security considerations** — container isolation, JWT auth, network sandboxing
- **Local → Production scaling plan** — 5 stages from SQLite/localhost to multi-region Azure
- **Phased delivery roadmap** — MVP → Production-Ready → Marketplace features

---

## 🗂️ Planned Full Implementation (Phase 1 MVP)

```
Compuber.sln
└── src/
    ├── Compuber.Marketplace.Api/   # ASP.NET Core 10 Web API + SignalR
    ├── Compuber.Agent/             # .NET cross-platform provider daemon
    └── Compuber.Shared/            # Shared models, DTOs, enums
```

Backend stack: **C# 12 · .NET 10 · EF Core · SignalR · SQLite → Azure SQL**

---

## 🤝 Contributing

This is a prototype / concept project. If you're interested in contributing or want to discuss the idea, open an issue!

---

## 📄 License

MIT
