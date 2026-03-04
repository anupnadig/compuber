"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Cpu, User, Shield, ArrowRight, Activity, Server, Zap } from "lucide-react";

const roles = [
  {
    key: "provider",
    label: "Provider",
    icon: Cpu,
    href: "/provider",
    color: "border-green-200 hover:border-green-400 hover:bg-green-50",
    iconColor: "text-green-600 bg-green-100",
    description: "Rent out your idle PC and earn credits",
    features: [
      "Toggle your node online / offline",
      "View assigned jobs in real-time",
      "Monitor CPU / RAM / GPU usage",
      "Track earnings history",
    ],
  },
  {
    key: "consumer",
    label: "Consumer",
    icon: User,
    href: "/consumer",
    color: "border-blue-200 hover:border-blue-400 hover:bg-blue-50",
    iconColor: "text-blue-600 bg-blue-100",
    description: "Submit Docker workloads and run them on provider machines",
    features: [
      "Submit jobs with any Docker image",
      "Watch live job progress & logs",
      "Cancel running jobs",
      "Browse your job history",
    ],
  },
  {
    key: "admin",
    label: "Service Owner",
    icon: Shield,
    href: "/admin",
    color: "border-purple-200 hover:border-purple-400 hover:bg-purple-50",
    iconColor: "text-purple-600 bg-purple-100",
    description: "Monitor and manage the entire marketplace",
    features: [
      "System-wide metrics overview",
      "All providers and their status",
      "All jobs across consumers",
      "Health and performance stats",
    ],
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <div className="text-center space-y-4 py-8">
        <div className="flex justify-center">
          <Badge variant="secondary" className="text-sm px-3 py-1 gap-1.5">
            <Activity className="h-3.5 w-3.5" />
            Interactive Prototype
          </Badge>
        </div>
        <h1 className="text-4xl font-bold tracking-tight">
          Welcome to <span className="text-blue-600">Compuber</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          A distributed compute marketplace — rent idle PCs to run Docker workloads.
          Select a role below to explore the prototype.
        </p>
        <div className="flex justify-center gap-6 text-sm text-muted-foreground pt-2">
          <span className="flex items-center gap-1.5"><Server className="h-4 w-4" /> 4 Mock Provider Nodes</span>
          <span className="flex items-center gap-1.5"><Zap className="h-4 w-4" /> Live Job Simulation</span>
          <span className="flex items-center gap-1.5"><Activity className="h-4 w-4" /> Real-Time Status Updates</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {roles.map((role) => {
          const Icon = role.icon;
          return (
            <Link key={role.key} href={role.href}>
              <Card className={`h-full cursor-pointer transition-all duration-200 ${role.color}`}>
                <CardHeader>
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${role.iconColor} mb-2`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="flex items-center justify-between">
                    {role.label}
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </CardTitle>
                  <CardDescription>{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {role.features.map((f) => (
                      <li key={f} className="text-sm text-muted-foreground flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-current flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="bg-muted/40">
        <CardHeader>
          <CardTitle className="text-base">How the demo works</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>• <strong>Submit a job</strong> as Consumer — the scheduler finds a matching provider node within ~3 seconds.</p>
          <p>• <strong>Watch the job progress</strong> — status transitions Pending → Assigned → Running → Completed with live logs.</p>
          <p>• <strong>Switch to Provider</strong> to see the job appear on your node and monitor resource usage.</p>
          <p>• <strong>Switch to Admin</strong> for a system-wide view of all nodes, jobs, and metrics.</p>
          <p>• All data is in-memory — refresh the page to reset to the initial state.</p>
        </CardContent>
      </Card>
    </div>
  );
}
