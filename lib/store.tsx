"use client";

import React, { createContext, useContext, useReducer, useCallback, useRef } from "react";
import { ProviderNode, Job, JobStatus, NodeStatus, SystemStats } from "@/types";
import { MOCK_NODES, MOCK_JOBS, LOG_LINES } from "./mock-data";

interface State {
  nodes: ProviderNode[];
  jobs: Job[];
  currentRole: "provider" | "consumer" | "admin";
  currentNodeId: string; // which node "I" am as provider
}

type Action =
  | { type: "SET_ROLE"; role: State["currentRole"] }
  | { type: "TOGGLE_NODE_STATUS"; nodeId: string }
  | { type: "UPDATE_NODE_METRICS"; nodeId: string; cpu: number; ram: number; gpu?: number }
  | { type: "ADD_JOB"; job: Job }
  | { type: "UPDATE_JOB"; jobId: string; patch: Partial<Job> }
  | { type: "CANCEL_JOB"; jobId: string }
  | { type: "APPEND_LOG"; jobId: string; line: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_ROLE":
      return { ...state, currentRole: action.role };

    case "TOGGLE_NODE_STATUS": {
      return {
        ...state,
        nodes: state.nodes.map((n) =>
          n.id === action.nodeId
            ? { ...n, status: n.status === "offline" ? "online" : n.status === "busy" ? "busy" : "offline" }
            : n
        ),
      };
    }

    case "UPDATE_NODE_METRICS":
      return {
        ...state,
        nodes: state.nodes.map((n) =>
          n.id === action.nodeId
            ? { ...n, cpuUsage: action.cpu, ramUsage: action.ram, gpuUsage: action.gpu ?? n.gpuUsage, lastHeartbeat: new Date() }
            : n
        ),
      };

    case "ADD_JOB":
      return { ...state, jobs: [action.job, ...state.jobs] };

    case "UPDATE_JOB":
      return {
        ...state,
        jobs: state.jobs.map((j) => (j.id === action.jobId ? { ...j, ...action.patch } : j)),
        nodes: action.patch.status === "running" && action.patch.assignedNodeId
          ? state.nodes.map((n) => n.id === action.patch.assignedNodeId ? { ...n, status: "busy" as NodeStatus } : n)
          : action.patch.status === "completed" || action.patch.status === "failed" || action.patch.status === "cancelled"
          ? state.nodes.map((n) => {
              const job = state.jobs.find((j) => j.id === action.jobId);
              return job?.assignedNodeId === n.id ? { ...n, status: "online" as NodeStatus, jobsCompleted: n.jobsCompleted + (action.patch.status === "completed" ? 1 : 0), creditsEarned: n.creditsEarned + (action.patch.status === "completed" ? Math.floor(Math.random() * 15) + 5 : 0) } : n;
            })
          : state.nodes,
      };

    case "CANCEL_JOB":
      return {
        ...state,
        jobs: state.jobs.map((j) =>
          j.id === action.jobId && ["pending", "assigned", "running"].includes(j.status)
            ? { ...j, status: "cancelled" as JobStatus, completedAt: new Date() }
            : j
        ),
      };

    case "APPEND_LOG":
      return {
        ...state,
        jobs: state.jobs.map((j) =>
          j.id === action.jobId ? { ...j, logs: [...j.logs, action.line] } : j
        ),
      };

    default:
      return state;
  }
}

interface StoreContextValue {
  state: State;
  dispatch: React.Dispatch<Action>;
  submitJob: (opts: { dockerImage: string; dockerCommand: string; cpuCores: number; ramGb: number; requiresGpu: boolean }) => void;
  cancelJob: (jobId: string) => void;
  toggleNodeStatus: (nodeId: string) => void;
  stats: SystemStats;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    nodes: MOCK_NODES,
    jobs: MOCK_JOBS,
    currentRole: "consumer",
    currentNodeId: "node-1",
  });

  const simulatingJobs = useRef<Set<string>>(new Set());

  const simulateJob = useCallback((jobId: string, assignedNodeId: string, assignedNodeName: string) => {
    if (simulatingJobs.current.has(jobId)) return;
    simulatingJobs.current.add(jobId);

    // assigned
    dispatch({ type: "UPDATE_JOB", jobId, patch: { status: "assigned", assignedNodeId, assignedNodeName, startedAt: new Date(), progress: 2 } });
    dispatch({ type: "APPEND_LOG", jobId, line: `[00:00] Job assigned to ${assignedNodeName}` });
    dispatch({ type: "APPEND_LOG", jobId, line: `[00:01] Pulling image from registry...` });

    // running after 2s
    setTimeout(() => {
      dispatch({ type: "UPDATE_JOB", jobId, patch: { status: "running", progress: 10 } });
      dispatch({ type: "APPEND_LOG", jobId, line: `[00:03] Container started. Executing command...` });
    }, 2000);

    // progress updates
    const logSteps = LOG_LINES.slice(5);
    logSteps.forEach((line, i) => {
      setTimeout(() => {
        const progress = Math.min(10 + Math.floor(((i + 1) / logSteps.length) * 85), 95);
        dispatch({ type: "UPDATE_JOB", jobId, patch: { progress } });
        dispatch({ type: "APPEND_LOG", jobId, line: `[${String(Math.floor((i + 1) * 8)).padStart(2, "0")}:${String(((i + 1) * 8) % 60).padStart(2, "0")}] ${line}` });
      }, 2000 + (i + 1) * 2500);
    });

    // completed
    const totalDuration = 2000 + logSteps.length * 2500 + 1500;
    setTimeout(() => {
      dispatch({ type: "UPDATE_JOB", jobId, patch: { status: "completed", progress: 100, exitCode: 0, completedAt: new Date() } });
      dispatch({ type: "APPEND_LOG", jobId, line: `[DONE] Container exited with code 0` });
      simulatingJobs.current.delete(jobId);
    }, totalDuration);
  }, []);

  const submitJob = useCallback((opts: { dockerImage: string; dockerCommand: string; cpuCores: number; ramGb: number; requiresGpu: boolean }) => {
    const jobId = `job-${Date.now()}`;
    const newJob: Job = {
      id: jobId,
      consumerName: "You (Demo User)",
      dockerImage: opts.dockerImage,
      dockerCommand: opts.dockerCommand,
      requiredCpuCores: opts.cpuCores,
      requiredRamGb: opts.ramGb,
      requiresGpu: opts.requiresGpu,
      status: "pending",
      submittedAt: new Date(),
      logs: [],
      progress: 0,
    };
    dispatch({ type: "ADD_JOB", job: newJob });

    // scheduler: find matching node after 3s
    setTimeout(() => {
      const availableNode = MOCK_NODES.find(
        (n) => n.status === "online" && n.cpuCores >= opts.cpuCores && n.ramGb >= opts.ramGb && (!opts.requiresGpu || n.hasGpu)
      );
      if (availableNode) {
        simulateJob(jobId, availableNode.id, availableNode.hostname);
      } else {
        dispatch({ type: "APPEND_LOG", jobId, line: "[scheduler] No matching provider available. Job queued..." });
      }
    }, 3000);
  }, [simulateJob]);

  const cancelJob = useCallback((jobId: string) => {
    dispatch({ type: "CANCEL_JOB", jobId });
    simulatingJobs.current.delete(jobId);
  }, []);

  const toggleNodeStatus = useCallback((nodeId: string) => {
    dispatch({ type: "TOGGLE_NODE_STATUS", nodeId });
  }, []);

  const stats: SystemStats = {
    totalProviders: state.nodes.length,
    onlineProviders: state.nodes.filter((n) => n.status === "online").length,
    busyProviders: state.nodes.filter((n) => n.status === "busy").length,
    totalJobs: state.jobs.length,
    pendingJobs: state.jobs.filter((j) => j.status === "pending").length,
    runningJobs: state.jobs.filter((j) => j.status === "running").length,
    completedJobs: state.jobs.filter((j) => j.status === "completed").length,
    failedJobs: state.jobs.filter((j) => j.status === "failed").length,
  };

  return (
    <StoreContext.Provider value={{ state, dispatch, submitJob, cancelJob, toggleNodeStatus, stats }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
