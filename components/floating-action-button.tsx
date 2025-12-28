"use client"

import { Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

interface FloatingActionButtonProps {
  onClick: () => void
  isFormOpen?: boolean
}

export default function FloatingActionButton({
  onClick,
  isFormOpen = false,
}: FloatingActionButtonProps) {
  const isMobile = useIsMobile()

  if (!isMobile) {
    return null
  }

  return (
    <Button
      onClick={onClick}
      size="lg"
      className={cn(
        "fixed bottom-20 right-4 z-40 rounded-full w-14 h-14 shadow-lg hover:shadow-xl transition-all",
        isFormOpen
          ? "bg-destructive hover:bg-destructive/90"
          : "bg-primary hover:bg-primary/90"
      )}
      aria-label={isFormOpen ? "Close form" : "Add transaction"}
    >
      {isFormOpen ? (
        <X className="w-6 h-6" />
      ) : (
        <Plus className="w-6 h-6" />
      )}
    </Button>
  )
}

