"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Spinner } from "@/components/ui/spinner"
import { Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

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

export default function BudgetManager() {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [addingBudget, setAddingBudget] = useState(false)
  const [deletingBudgetIds, setDeletingBudgetIds] = useState<Set<number>>(new Set())
  const { toast } = useToast()

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "">("")
  const [amount, setAmount] = useState("")
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    fetchBudgets()
    fetchCategories()
  }, [])

  const fetchBudgets = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/budgets")
      if (response.ok) {
        const data = await response.json()
        setBudgets(data)
      }
    } catch (error) {
      console.error("Failed to fetch budgets:", error)
      toast({
        title: "Error",
        description: "Failed to load budgets. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/categories")
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
      }
    } catch (error) {
      console.error("Failed to fetch categories:", error)
    }
  }

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCategoryId || !amount || addingBudget) return

    try {
      setAddingBudget(true)
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: Number(selectedCategoryId),
          amount: Number.parseFloat(amount),
          month,
          year,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setBudgets([...budgets, data])
        setSelectedCategoryId("")
        setAmount("")
        toast({
          title: "Budget added",
          description: "Budget has been set successfully.",
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to add budget")
      }
    } catch (error) {
      console.error("Failed to add budget:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add budget. Please try again.",
        variant: "destructive",
      })
    } finally {
      setAddingBudget(false)
    }
  }

  const handleDeleteBudget = async (id: number) => {
    try {
      setDeletingBudgetIds((prev) => new Set(prev).add(id))
      const response = await fetch(`/api/budgets/${id}`, { method: "DELETE" })
      if (response.ok) {
        setBudgets(budgets.filter((b) => b.id !== id))
        toast({
          title: "Budget deleted",
          description: "Budget has been deleted successfully.",
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to delete budget")
      }
    } catch (error) {
      console.error("Failed to delete budget:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete budget. Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeletingBudgetIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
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

  const expenseCategories = categories.filter((c) => c.type === "expense")

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage Budgets</CardTitle>
        <CardDescription>Set monthly budgets for your expense categories</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add Budget Form */}
        <form onSubmit={handleAddBudget} className="space-y-4 p-4 bg-muted rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Category</label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value ? Number(e.target.value) : "")}
                className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="">Select a category</option>
                {expenseCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Amount</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="pl-7"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Month</label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                {monthNames.map((name, index) => (
                  <option key={index + 1} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Year</label>
              <Input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                min={2020}
                max={2100}
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={addingBudget}>
            {addingBudget ? (
              <>
                <Spinner className="mr-2" />
                Adding...
              </>
            ) : (
              "Add Budget"
            )}
          </Button>
        </form>

        {/* Budgets List */}
        <div>
          <h3 className="font-semibold mb-3 text-sm md:text-base">Current Budgets</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : budgets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No budgets set yet</p>
          ) : (
            <div className="space-y-2">
              {budgets.map((budget) => (
                <div
                  key={budget.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-md hover:bg-muted/80 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: budget.category?.color || "#3b82f6" }}
                      />
                      <span className="text-sm font-medium">{budget.category?.name || "Unknown"}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {monthNames[budget.month - 1]} {budget.year} - ₹{budget.amount.toFixed(2)}
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deletingBudgetIds.has(budget.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                      >
                        {deletingBudgetIds.has(budget.id) ? (
                          <Spinner className="w-4 h-4" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Budget?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete the budget for {budget.category?.name}?
                          <br />
                          <br />
                          <strong>Amount:</strong> ₹{budget.amount.toFixed(2)}
                          <br />
                          <strong>Period:</strong> {monthNames[budget.month - 1]} {budget.year}
                          <br />
                          <br />
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeleteBudget(budget.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

