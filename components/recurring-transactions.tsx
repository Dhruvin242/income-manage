"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Spinner } from "@/components/ui/spinner"
import { Trash2, Pause, Play } from "lucide-react"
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

interface RecurringTransaction {
  id: number
  type: "income" | "expense"
  category_id: number
  category: Category | null
  amount: number
  description: string
  frequency: "daily" | "weekly" | "monthly" | "yearly"
  start_date: string
  end_date: string | null
  next_date: string
  is_active: boolean
}

export default function RecurringTransactions() {
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [addingRecurring, setAddingRecurring] = useState(false)
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set())
  const { toast } = useToast()

  const [type, setType] = useState<"income" | "expense">("expense")
  const [categoryId, setCategoryId] = useState<number | "">("")
  const [amount, setAmount] = useState("")
  const [description, setDescription] = useState("")
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly" | "yearly">("monthly")
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0])
  const [endDate, setEndDate] = useState("")

  useEffect(() => {
    fetchRecurring()
    fetchCategories()
  }, [])

  useEffect(() => {
    setCategoryId("")
  }, [type])

  const fetchRecurring = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/recurring-transactions")
      if (response.ok) {
        const data = await response.json()
        setRecurring(data)
      }
    } catch (error) {
      console.error("Failed to fetch recurring transactions:", error)
      toast({
        title: "Error",
        description: "Failed to load recurring transactions. Please try again.",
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

  const handleAddRecurring = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!categoryId || !amount || !startDate || addingRecurring) return

    try {
      setAddingRecurring(true)
      const response = await fetch("/api/recurring-transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category_id: Number(categoryId),
          amount: Number.parseFloat(amount),
          description,
          frequency,
          start_date: startDate,
          end_date: endDate || null,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setRecurring([...recurring, data])
        setCategoryId("")
        setAmount("")
        setDescription("")
        setStartDate(new Date().toISOString().split("T")[0])
        setEndDate("")
        toast({
          title: "Recurring transaction added",
          description: `${type === "income" ? "Income" : "Expense"} will be created automatically.`,
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to add recurring transaction")
      }
    } catch (error) {
      console.error("Failed to add recurring transaction:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add recurring transaction. Please try again.",
        variant: "destructive",
      })
    } finally {
      setAddingRecurring(false)
    }
  }

  const handleDeleteRecurring = async (id: number) => {
    try {
      setDeletingIds((prev) => new Set(prev).add(id))
      const response = await fetch(`/api/recurring-transactions/${id}`, { method: "DELETE" })
      if (response.ok) {
        setRecurring(recurring.filter((r) => r.id !== id))
        toast({
          title: "Recurring transaction deleted",
          description: "Recurring transaction has been deleted successfully.",
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to delete recurring transaction")
      }
    } catch (error) {
      console.error("Failed to delete recurring transaction:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete recurring transaction. Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeletingIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
  }

  const handleToggleActive = async (id: number, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/recurring-transactions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentStatus }),
      })

      if (response.ok) {
        const data = await response.json()
        setRecurring(recurring.map((r) => (r.id === id ? data : r)))
        toast({
          title: currentStatus ? "Paused" : "Resumed",
          description: `Recurring transaction has been ${currentStatus ? "paused" : "resumed"}.`,
        })
      }
    } catch (error) {
      console.error("Failed to toggle recurring transaction:", error)
      toast({
        title: "Error",
        description: "Failed to update recurring transaction. Please try again.",
        variant: "destructive",
      })
    }
  }

  const currentCategories = categories.filter((cat) => cat.type === type)

  const frequencyLabels = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recurring Transactions</CardTitle>
        <CardDescription>Set up automatic transactions that repeat on a schedule</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add Recurring Transaction Form */}
        <form onSubmit={handleAddRecurring} className="space-y-4 p-4 bg-muted rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setType("income")}
                  className={`flex-1 py-2 px-3 rounded-md font-medium transition-colors ${
                    type === "income"
                      ? "bg-green-600 text-white"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => setType("expense")}
                  className={`flex-1 py-2 px-3 rounded-md font-medium transition-colors ${
                    type === "expense"
                      ? "bg-red-600 text-white"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  Expense
                </button>
              </div>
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
              <label className="block text-sm font-medium text-foreground mb-2">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
                className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="">Select a category</option>
                {currentCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as typeof frequency)}
                className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Start Date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">End Date (Optional)</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Description</label>
            <Input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a note (optional)"
            />
          </div>

          <Button type="submit" className="w-full" disabled={addingRecurring}>
            {addingRecurring ? (
              <>
                <Spinner className="mr-2" />
                Adding...
              </>
            ) : (
              "Add Recurring Transaction"
            )}
          </Button>
        </form>

        {/* Recurring Transactions List */}
        <div>
          <h3 className="font-semibold mb-3 text-sm md:text-base">Active Recurring Transactions</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : recurring.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recurring transactions set up yet</p>
          ) : (
            <div className="space-y-2">
              {recurring.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-md hover:bg-muted/80 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.category?.color || "#3b82f6" }}
                      />
                      <span className="text-sm font-medium">{item.category?.name || "Unknown"}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          item.type === "income"
                            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200"
                            : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200"
                        }`}
                      >
                        {item.type}
                      </span>
                      {!item.is_active && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-200">
                          Paused
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      ₹{item.amount.toFixed(2)} • {frequencyLabels[item.frequency]} • Next:{" "}
                      {new Date(item.next_date).toLocaleDateString()}
                    </div>
                    {item.description && (
                      <div className="text-xs text-muted-foreground mt-1">{item.description}</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleActive(item.id, item.is_active)}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950"
                    >
                      {item.is_active ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingIds.has(item.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                        >
                          {deletingIds.has(item.id) ? (
                            <Spinner className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Recurring Transaction?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this recurring {item.type} transaction?
                            <br />
                            <br />
                            <strong>Category:</strong> {item.category?.name || "Unknown"}
                            <br />
                            <strong>Amount:</strong> ₹{item.amount.toFixed(2)}
                            <br />
                            <strong>Frequency:</strong> {frequencyLabels[item.frequency]}
                            <br />
                            <br />
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteRecurring(item.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

