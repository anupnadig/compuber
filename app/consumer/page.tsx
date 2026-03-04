"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { JobStatusBadge } from "@/components/shared/StatusBadge";
import { Plus, X, Cpu, MemoryStick, Zap, Send } from "lucide-react";

const PRESET_JOBS = [
  { label: "Python Data Processing", image: "python:3.11-slim", command: "python process.py --input data.csv", cpu: 4, ram: 8, gpu: false },
  { label: "PyTorch ML Training", image: "pytorch/pytorch:2.0-cuda11.7", command: "python train.py --epochs 10", cpu: 8, ram: 32, gpu: true },
  { label: "Node.js Build", image: "node:20-alpine", command: "node build.js --output dist/", cpu: 4, ram: 8, gpu: false },
  { label: "TensorFlow GPU Job", image: "tensorflow/tensorflow:latest-gpu", command: "python model.py --train", cpu: 8, ram: 16, gpu: true },
];

export default function ConsumerPage() {
  const { state, submitJob, cancelJob } = useStore();
  const myJobs = state.jobs.filter((j) => j.consumerName === "You (Demo User)" || j.consumerName === "Sarah Johnson" || j.consumerName === "DevCo Inc.");

  const [form, setForm] = useState({ dockerImage: "", dockerCommand: "", cpuCores: 4, ramGb: 8, requiresGpu: false });
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  function applyPreset(preset: typeof PRESET_JOBS[0]) {
    setForm({ dockerImage: preset.image, dockerCommand: preset.command, cpuCores: preset.cpu, ramGb: preset.ram, requiresGpu: preset.gpu });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.dockerImage.trim()) return;
    setSubmitting(true);
    submitJob(form);
    setForm({ dockerImage: "", dockerCommand: "", cpuCores: 4, ramGb: 8, requiresGpu: false });
    setTimeout(() => { setSubmitting(false); setShowForm(false); }, 500);
  }

  const runningJobs = myJobs.filter((j) => ["running", "assigned"].includes(j.status));
  const pendingJobs = myJobs.filter((j) => j.status === "pending");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Consumer Dashboard</h1>
          <p className="text-muted-foreground text-sm">Submit Docker jobs to available provider nodes</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Submit Job"}
        </Button>
      </div>

      {/* Submit form */}
      {showForm && (
        <Card className="border-blue-200">
          <CardHeader>
            <CardTitle className="text-base">New Job</CardTitle>
            <CardDescription>Configure and submit a Docker-based workload</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Presets */}
            <div className="mb-4">
              <p className="text-xs text-muted-foreground mb-2">Quick presets:</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_JOBS.map((p) => (
                  <Button key={p.label} variant="outline" size="sm" onClick={() => applyPreset(p)} className="text-xs">
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="image">Docker Image</Label>
                  <Input id="image" placeholder="e.g. python:3.11-slim" value={form.dockerImage} onChange={(e) => setForm({ ...form, dockerImage: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cmd">Command</Label>
                  <Input id="cmd" placeholder="e.g. python script.py" value={form.dockerCommand} onChange={(e) => setForm({ ...form, dockerCommand: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Cpu className="h-3.5 w-3.5" />CPU Cores</Label>
                  <Input type="number" min={1} max={32} value={form.cpuCores} onChange={(e) => setForm({ ...form, cpuCores: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><MemoryStick className="h-3.5 w-3.5" />RAM (GB)</Label>
                  <Input type="number" min={1} max={256} value={form.ramGb} onChange={(e) => setForm({ ...form, ramGb: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Zap className="h-3.5 w-3.5" />Requires GPU</Label>
                  <div className="flex items-center h-10">
                    <input type="checkbox" id="gpu" checked={form.requiresGpu} onChange={(e) => setForm({ ...form, requiresGpu: e.target.checked })} className="h-4 w-4 mr-2" />
                    <label htmlFor="gpu" className="text-sm">GPU required</label>
                  </div>
                </div>
              </div>
              <Button type="submit" disabled={submitting || !form.dockerImage} className="gap-2 w-full md:w-auto">
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Submit Job"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Jobs", value: myJobs.length, color: "text-foreground" },
          { label: "Running", value: runningJobs.length, color: "text-indigo-600" },
          { label: "Pending", value: pendingJobs.length, color: "text-yellow-600" },
          { label: "Completed", value: myJobs.filter((j) => j.status === "completed").length, color: "text-green-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4 pb-4">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Jobs list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Jobs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {myJobs.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No jobs yet. Submit one above!</p>
          )}
          {myJobs.map((job) => (
            <div key={job.id} className="border rounded-lg overflow-hidden">
              <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => setExpandedJob(expandedJob === job.id ? null : job.id)}
              >
                <div className="flex-1 min-w-0 mr-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{job.dockerImage}</code>
                    {job.requiresGpu && <span className="text-xs text-purple-600 font-medium flex items-center gap-0.5"><Zap className="h-3 w-3" />GPU</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{job.dockerCommand || "—"}</p>
                  {job.assignedNodeName && (
                    <p className="text-xs text-muted-foreground">Node: <strong>{job.assignedNodeName}</strong></p>
                  )}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {["pending", "assigned", "running"].includes(job.status) && (
                    <Button variant="ghost" size="sm" className="text-xs h-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={(e) => { e.stopPropagation(); cancelJob(job.id); }}>
                      Cancel
                    </Button>
                  )}
                  <JobStatusBadge status={job.status} />
                </div>
              </div>

              {expandedJob === job.id && (
                <div className="border-t bg-muted/20 p-3 space-y-3">
                  {(job.status === "running" || job.status === "assigned") && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Progress</span><span>{job.progress}%</span>
                      </div>
                      <Progress value={job.progress} className="h-1.5" />
                    </div>
                  )}
                  <div className="bg-black rounded-md p-3 h-40 overflow-y-auto font-mono text-xs text-green-400 space-y-0.5">
                    {job.logs.length === 0 ? (
                      <span className="text-gray-500">No logs yet...</span>
                    ) : (
                      job.logs.map((line, i) => <div key={i}>{line}</div>)
                    )}
                    {job.status === "running" && <div className="animate-pulse">_</div>}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <span>Submitted: {job.submittedAt.toLocaleTimeString()}</span>
                    {job.startedAt && <span>Started: {job.startedAt.toLocaleTimeString()}</span>}
                    {job.completedAt && <span>Completed: {job.completedAt.toLocaleTimeString()}</span>}
                    {job.exitCode !== undefined && <span>Exit code: <strong className={job.exitCode === 0 ? "text-green-600" : "text-red-600"}>{job.exitCode}</strong></span>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
