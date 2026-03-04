"use client";

import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { NodeStatusBadge, JobStatusBadge } from "@/components/shared/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Server, Activity, CheckCircle, XCircle, Clock, Cpu, MemoryStick, Zap, Users } from "lucide-react";

export default function AdminPage() {
  const { state, stats } = useStore();

  const statCards = [
    { label: "Total Providers", value: stats.totalProviders, icon: Server, color: "text-foreground", bg: "bg-gray-100" },
    { label: "Online Nodes", value: stats.onlineProviders, icon: Activity, color: "text-green-600", bg: "bg-green-100" },
    { label: "Busy Nodes", value: stats.busyProviders, icon: Cpu, color: "text-orange-600", bg: "bg-orange-100" },
    { label: "Running Jobs", value: stats.runningJobs, icon: Zap, color: "text-indigo-600", bg: "bg-indigo-100" },
    { label: "Pending Jobs", value: stats.pendingJobs, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100" },
    { label: "Completed Jobs", value: stats.completedJobs, icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
    { label: "Failed Jobs", value: stats.failedJobs, icon: XCircle, color: "text-red-600", bg: "bg-red-100" },
    { label: "Total Jobs", value: stats.totalJobs, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Service Owner Dashboard</h1>
        <p className="text-muted-foreground text-sm">System-wide view of the Compuber marketplace</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center`}>
                    <Icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <div>
                    <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-muted-foreground leading-tight">{s.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="providers">
        <TabsList>
          <TabsTrigger value="providers">Provider Nodes ({state.nodes.length})</TabsTrigger>
          <TabsTrigger value="jobs">All Jobs ({state.jobs.length})</TabsTrigger>
        </TabsList>

        {/* Providers tab */}
        <TabsContent value="providers" className="space-y-3 mt-4">
          {state.nodes.map((node) => (
            <Card key={node.id}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="font-semibold text-sm">{node.hostname}</span>
                      <NodeStatusBadge status={node.status} />
                      {node.hasGpu && (
                        <span className="text-xs text-purple-600 font-medium flex items-center gap-0.5">
                          <Zap className="h-3 w-3" />{node.gpuModel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{node.ownerName} · {node.os} · {node.cpuModel}</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground flex items-center gap-1"><Cpu className="h-3 w-3" />CPU</span>
                          <span>{node.cpuUsage}%</span>
                        </div>
                        <Progress value={node.cpuUsage} className="h-1.5" />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground flex items-center gap-1"><MemoryStick className="h-3 w-3" />RAM</span>
                          <span>{node.ramUsage}%</span>
                        </div>
                        <Progress value={node.ramUsage} className="h-1.5" />
                      </div>
                      {node.hasGpu && (
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground flex items-center gap-1"><Zap className="h-3 w-3" />GPU</span>
                            <span>{node.gpuUsage ?? 0}%</span>
                          </div>
                          <Progress value={node.gpuUsage ?? 0} className="h-1.5" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground flex-shrink-0">
                    <p className="font-medium text-foreground">{node.jobsCompleted} jobs</p>
                    <p>{node.creditsEarned} credits</p>
                    <p className="mt-1">{node.cpuCores} cores / {node.ramGb}GB RAM</p>
                    <p>Heartbeat: {node.lastHeartbeat.toLocaleTimeString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Jobs tab */}
        <TabsContent value="jobs" className="space-y-2 mt-4">
          {state.jobs.map((job) => (
            <Card key={job.id}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{job.dockerImage}</code>
                      {job.requiresGpu && <span className="text-xs text-purple-600 flex items-center gap-0.5"><Zap className="h-3 w-3" />GPU</span>}
                      <JobStatusBadge status={job.status} />
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{job.dockerCommand}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span>Consumer: <strong className="text-foreground">{job.consumerName}</strong></span>
                      {job.assignedNodeName && <span>Node: <strong className="text-foreground">{job.assignedNodeName}</strong></span>}
                      <span>Submitted: {job.submittedAt.toLocaleTimeString()}</span>
                    </div>
                    {["running", "assigned"].includes(job.status) && (
                      <div className="mt-2">
                        <Progress value={job.progress} className="h-1" />
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground text-right flex-shrink-0">
                    <p>{job.requiredCpuCores} cores / {job.requiredRamGb}GB</p>
                    {job.exitCode !== undefined && (
                      <p className={job.exitCode === 0 ? "text-green-600" : "text-red-600"}>exit: {job.exitCode}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
