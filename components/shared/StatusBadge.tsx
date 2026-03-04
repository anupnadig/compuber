import { Badge } from "@/components/ui/badge";
import { JobStatus, NodeStatus } from "@/types";

const jobColors: Record<JobStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  assigned: "bg-blue-100 text-blue-800 border-blue-200",
  running: "bg-indigo-100 text-indigo-800 border-indigo-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  failed: "bg-red-100 text-red-800 border-red-200",
  cancelled: "bg-gray-100 text-gray-800 border-gray-200",
};

const nodeColors: Record<NodeStatus, string> = {
  online: "bg-green-100 text-green-800 border-green-200",
  offline: "bg-gray-100 text-gray-600 border-gray-200",
  busy: "bg-orange-100 text-orange-800 border-orange-200",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${jobColors[status]}`}>
      {status === "running" && <span className="mr-1 h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function NodeStatusBadge({ status }: { status: NodeStatus }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${nodeColors[status]}`}>
      {status === "online" && <span className="mr-1 h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />}
      {status === "busy" && <span className="mr-1 h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
