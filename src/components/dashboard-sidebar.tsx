
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { Home, Settings, User as UserIcon, Bus, Map, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";
import { Logo } from "./icons";


const navLinks = [
    { href: "/dashboard", icon: Home, label: "Dashboard", roles: ["admin", "driver", "student"] },
    { href: "/dashboard/admin", icon: Shield, label: "Admin Panel", roles: ["admin"] },
    { href: "/dashboard/driver", icon: Bus, label: "My Route", roles: ["driver"] },
    { href: "/dashboard/student", icon: Map, label: "Track Bus", roles: ["student"] },
    { href: "/dashboard/profile", icon: UserIcon, label: "Profile", roles: ["admin", "driver", "student"] },
];

export function DashboardSidebar({ user }: { user: User }) {
  const pathname = usePathname();
  const userNavItems = navLinks.filter(item => item.roles.includes(user.role));

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
      <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
        <Link
          href="/dashboard"
          className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
        >
          <Logo className="h-4 w-4 transition-all group-hover:scale-110" />
          <span className="sr-only">BusTrack Pro</span>
        </Link>
        <TooltipProvider>
          {userNavItems.map((item) => (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8",
                    (pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))) && "bg-accent text-accent-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="sr-only">{item.label}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      </nav>
      <nav className="mt-auto flex flex-col items-center gap-4 px-2 sm:py-5">
        <TooltipProvider>
            <Tooltip>
            <TooltipTrigger asChild>
                <Link
                href="/dashboard/profile"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
                >
                <Settings className="h-5 w-5" />
                <span className="sr-only">Settings</span>
                </Link>
            </TooltipTrigger>
            <TooltipContent side="right">Settings</TooltipContent>
            </Tooltip>
        </TooltipProvider>
      </nav>
    </aside>
  );
}
