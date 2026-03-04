"use client";

import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { NodeStatusBadge, JobStatusBadge } from "@/components/shared/StatusBadge";
import { Cpu, MemoryStick, Zap, Power, Clock, CheckCircle, Coins, Monitor } from "lucide-react";

export default function ProviderPage() {
  const { state, toggleNodeStatus } = useStore();
  const myNode = state.nodes.find((n) => n.id === state.currentNodeId)!;
  const myJobs = state.jobs.filter((j) => j.assignedNodeId === myNode.id);
  const activeJob = myJobs.find((j) => j.status === "running" || j.status === "assigned");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Provider Dashboard</h1>
        <p className="text-muted-foreground text-sm">You are: <strong>{myNode.ownerName}</strong> — {myNode.hostname}</p>
      </div>

      {/* Node status card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Monitor className="h-5 w-5 text-muted-foreground" />
                <div>
                  <CardTitle className="text-base">{myNode.hostname}</CardTitle>
                  <CardDescription>{myNode.os} · {myNode.cpuModel}</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <NodeStatusBadge status={myNode.status} />
                <Button
                  variant={myNode.status === "offline" ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleNodeStatus(myNode.id)}
                  disabled={myNode.status === "busy"}
                  className="gap-1.5"
                >
                  <Power className="h-3.5 w-3.5" />
                  {myNode.status === "offline" ? "Go Online" : myNode.status === "busy" ? "Busy" : "Go Offline"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="flex items-center gap-1 text-muted-foreground"><Cpu className="h-3.5 w-3.5" />CPU</span>
                  <span className="font-medium">{myNode.cpuUsage}%</span>
                </div>
                <Progress value={myNode.cpuUsage} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">{myNode.cpuCores} cores</p>
              </div>
              <div>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="flex items-center gap-1 text-muted-foreground"><MemoryStick className="h-3.5 w-3.5" />RAM</span>
                  <span className="font-medium">{myNode.ramUsage}%</span>
                </div>
                <Progress value={myNode.ramUsage} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">{myNode.ramGb} GB total</p>
              </div>
              {myNode.hasGpu && (
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-1 text-muted-foreground"><Zap className="h-3.5 w-3.5" />GPU</span>
                    <span className="font-medium">{myNode.gpuUsage ?? 0}%</span>
                  </div>
                  <Progress value={myNode.gpuUsage ?? 0} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">{myNode.gpuModel}</p>
                </div>
              )}
            </div>
            <div className="pt-2 border-t text-sm text-muted-foreground flex gap-4">
              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{myNode.availabilitySchedule}</span>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <Coins className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{myNode.creditsEarned}</p>
                  <p className="text-xs text-muted-foreground">Credits earned</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{myNode.jobsCompleted}</p>
                  <p className="text-xs text-muted-foreground">Jobs completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Active job */}
      {activeJob && (
        <Card className="border-indigo-200 bg-indigo-50/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                Active Job
              </CardTitle>
              <JobStatusBadge status={activeJob.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">Image:</span> <code className="text-xs bg-muted px-1 py-0.5 rounded">{activeJob.dockerImage}</code></p>
              <p><span className="text-muted-foreground">Command:</span> <code className="text-xs bg-muted px-1 py-0.5 rounded">{activeJob.dockerCommand}</code></p>
              <p><span className="text-muted-foreground">Consumer:</span> {activeJob.consumerName}</p>
            </div>
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span><span>{activeJob.progress}%</span>
              </div>
              <Progress value={activeJob.progress} className="h-2" />
            </div>
            <div className="bg-black rounded-md p-3 h-32 overflow-y-auto font-mono text-xs text-green-400 space-y-0.5">
              {activeJob.logs.map((line, i) => <div key={i}>{line}</div>)}
              {activeJob.status === "running" && <div className="animate-pulse">_</div>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Job history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Job History</CardTitle>
        </CardHeader>
        <CardContent>
          {myJobs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No jobs have run on this node yet.</p>
          ) : (
            <div className="space-y-2">
              {myJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 text-sm">
                  <div>
                    <p className="font-medium font-mono text-xs">{job.dockerImage}</p>
                    <p className="text-muted-foreground text-xs">{job.consumerName} · {job.submittedAt.toLocaleTimeString()}</p>
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
