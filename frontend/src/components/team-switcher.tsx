"use client"

import * as React from "react"

import {
  SidebarMenu,

  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function TeamSwitcher({
  team,
}: {
  team: {
    name: string
    logo: React.ElementType
    plan?: string
  }
}) {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap"><img src="/clinic.svg" alt="" className="size-10 shrink-0 group-data-[collapsible=icon]:size-8"/>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="font-bold text-base tracking-tight">{team.name}</span>
            {team.plan && (
              <span className="truncate text-xs text-sidebar-foreground/70">
                {team.plan}
              </span>
            )}
          </div>
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
