"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Cpu, User, Shield, Activity } from "lucide-react";

const roles = [
  { key: "consumer", label: "Consumer", icon: User, href: "/consumer", color: "bg-blue-600" },
  { key: "provider", label: "Provider", icon: Cpu, href: "/provider", color: "bg-green-600" },
  { key: "admin", label: "Admin", icon: Shield, href: "/admin", color: "bg-purple-600" },
] as const;

export function Navbar() {
  const { state, dispatch } = useStore();
  const router = useRouter();
  const pathname = usePathname();

  const activeRole = roles.find((r) => pathname.startsWith(r.href));

  return (
    <nav className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Activity className="h-5 w-5 text-blue-600" />
            <span>Compuber</span>
            <Badge variant="secondary" className="text-xs">Demo</Badge>
          </Link>

          <div className="flex gap-1">
            {roles.map((role) => {
              const Icon = role.icon;
              const isActive = pathname.startsWith(role.href);
              return (
                <Button
                  key={role.key}
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => {
                    dispatch({ type: "SET_ROLE", role: role.key });
                    router.push(role.href);
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {role.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {activeRole && (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Viewing as <strong className="text-foreground">{activeRole.label}</strong>
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}
