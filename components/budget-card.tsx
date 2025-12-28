"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { AlertCircle } from "lucide-react"

interface Category {
  id: number
  name: string
  type: "income" | "expense"
  color: string
}

interface Budget {
  id: number
  category_id: number
  category: Category | null
  amount: number
  month: number
  year: number
}

interface BudgetCardProps {
  budget: Budget
  spent: number
}

export default function BudgetCard({ budget, spent }: BudgetCardProps) {
  const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0
  const remaining = budget.amount - spent
  const isOverBudget = spent > budget.amount
  const isNearBudget = percentage >= 80 && percentage < 100

  const getProgressColor = () => {
    if (isOverBudget) return "bg-red-500"
    if (isNearBudget) return "bg-yellow-500"
    return "bg-green-500"
  }

  const getTextColor = () => {
    if (isOverBudget) return "text-red-600 dark:text-red-400"
    if (isNearBudget) return "text-yellow-600 dark:text-yellow-400"
    return "text-green-600 dark:text-green-400"
  }

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]

  return (
    <Card className="relative">
      {isOverBudget && (
        <div className="absolute top-2 right-2">
          <AlertCircle className="w-5 h-5 text-red-500" />
        </div>
      )}
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm md:text-base font-semibold">
            {budget.category?.name || "Unknown Category"}
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            {monthNames[budget.month - 1]} {budget.year}
          </span>
        </div>
        <CardDescription className="text-xs">
          Budget: ₹{budget.amount.toFixed(2)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Spent</span>
            <span className={`font-semibold ${getTextColor()}`}>
              ₹{spent.toFixed(2)} / ₹{budget.amount.toFixed(2)}
            </span>
          </div>
          <Progress value={Math.min(percentage, 100)} className="h-2" />
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">
              {percentage.toFixed(1)}% used
            </span>
            <span className={isOverBudget ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}>
              {isOverBudget
                ? `Over by ₹${Math.abs(remaining).toFixed(2)}`
                : `Remaining: ₹${remaining.toFixed(2)}`}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

