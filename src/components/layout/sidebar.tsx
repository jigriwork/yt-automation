"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Youtube, PlaySquare, BarChart3, Settings, Activity } from "lucide-react"

import { cn } from "@/lib/utils"

const navItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Channels",
    href: "/channels",
    icon: Youtube,
  },
  {
    title: "Pipeline",
    href: "/pipeline",
    icon: PlaySquare,
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    title: "System Status",
    href: "/system-status",
    icon: Activity,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card px-3 py-4">
      <div className="mb-8 flex items-center px-3">
        <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <PlaySquare className="size-5" />
        </div>
        <div className="ml-3 flex flex-col">
          <span className="text-sm font-semibold leading-none">YT Auto OS</span>
          <span className="text-xs text-muted-foreground mt-1">v1.2.0-beta</span>
        </div>
      </div>
      <div className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent/50 text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
              )}
            >
              <item.icon
                className={cn(
                  "mr-3 size-4 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-accent-foreground"
                )}
                aria-hidden="true"
              />
              {item.title}
            </Link>
          )
        })}
      </div>
      
      <div className="mt-8 border-t pt-4">
         <div className="flex items-center px-3 py-2">
            <div className="size-2 rounded-full bg-green-500 mr-2" />
            <span className="text-xs text-muted-foreground font-medium">System Online</span>
         </div>
      </div>
    </div>
  )
}
