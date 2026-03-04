export type UserRole = "provider" | "consumer" | "admin";

export type NodeStatus = "online" | "offline" | "busy";
export type JobStatus = "pending" | "assigned" | "running" | "completed" | "failed" | "cancelled";

export interface ProviderNode {
  id: string;
  ownerName: string;
  hostname: string;
  os: string;
  cpuModel: string;
  cpuCores: number;
  ramGb: number;
  hasGpu: boolean;
  gpuModel?: string;
  gpuVramGb?: number;
  status: NodeStatus;
  lastHeartbeat: Date;
  cpuUsage: number;
  ramUsage: number;
  gpuUsage?: number;
  jobsCompleted: number;
  creditsEarned: number;
  availabilitySchedule: string;
}

export interface Job {
  id: string;
  consumerName: string;
  dockerImage: string;
  dockerCommand: string;
  requiredCpuCores: number;
  requiredRamGb: number;
  requiresGpu: boolean;
  status: JobStatus;
  submittedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  assignedNodeId?: string;
  assignedNodeName?: string;
  exitCode?: number;
  logs: string[];
  progress: number;
}

export interface SystemStats {
  totalProviders: number;
  onlineProviders: number;
  busyProviders: number;
  totalJobs: number;
  pendingJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
}
