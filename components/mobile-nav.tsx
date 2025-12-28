"use client"

import { Home, Calendar, BarChart3, Tag, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

interface MobileNavProps {
  activeTab: "overview" | "monthly" | "yearly" | "categories"
  onTabChange: (tab: "overview" | "monthly" | "yearly" | "categories") => void
  onAddClick: () => void
}

export default function MobileNav({ activeTab, onTabChange, onAddClick }: MobileNavProps) {
  const isMobile = useIsMobile()

  if (!isMobile) {
    return null
  }

  const navItems = [
    { id: "overview" as const, label: "Overview", icon: Home },
    { id: "monthly" as const, label: "Monthly", icon: Calendar },
    { id: "yearly" as const, label: "Yearly", icon: BarChart3 },
    { id: "categories" as const, label: "Categories", icon: Tag },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 h-full rounded-lg transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-label={item.label}
            >
              <Icon className={cn("w-5 h-5", isActive && "text-primary")} />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          )
        })}
        <button
          onClick={onAddClick}
          className="flex flex-col items-center justify-center gap-1 flex-1 h-full rounded-lg text-primary hover:bg-primary/10 transition-colors"
          aria-label="Add Transaction"
        >
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
            <Plus className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium">Add</span>
        </button>
      </div>
    </nav>
  )
}

