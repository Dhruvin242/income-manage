"use client"

import { useState, useEffect } from "react"
import {
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import TransactionForm from "@/components/transaction-form"
import TransactionList from "@/components/transaction-list"
import TransactionListMobile from "@/components/transaction-list-mobile"
import MonthlyReport from "@/components/monthly-report"
import YearlyReport from "@/components/yearly-report"
import CategoryManager from "@/components/category-manager"
import BudgetManager from "@/components/budget-manager"
import BudgetCard from "@/components/budget-card"
import RecurringTransactions from "@/components/recurring-transactions"
import SearchFilters from "@/components/search-filters"
import MobileNav from "@/components/mobile-nav"
import FloatingActionButton from "@/components/floating-action-button"
import { useIsMobile } from "@/hooks/use-mobile"
import { exportToCSV, exportToPDF, shareTransactions } from "@/lib/export"
import { isOnline, onOnlineStatusChange, saveTransactionOffline, syncPendingTransactions } from "@/lib/offline"
import { Download, Share2, Wifi, WifiOff } from "lucide-react"

interface Category {
  id: number
  name: string
  type: "income" | "expense"
  color: string
}

interface Transaction {
  id: number
  type: "income" | "expense"
  category_id: number
  category: Category | null
  amount: number
  description: string
  date: string
}

export default function Home() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [showForm, setShowForm] = useState(false)
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all")
  const [loading, setLoading] = useState(true)
  const [addingTransaction, setAddingTransaction] = useState(false)
  const [deletingTransactionIds, setDeletingTransactionIds] = useState<Set<number>>(new Set())
  const [activeTab, setActiveTab] = useState<"overview" | "monthly" | "yearly" | "categories" | "budgets" | "recurring">("overview")
  const [categories, setCategories] = useState<Category[]>([])
  const [budgets, setBudgets] = useState<any[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [onlineStatus, setOnlineStatus] = useState(true)
  const { toast } = useToast()
  const isMobile = useIsMobile()

  useEffect(() => {
    fetchTransactions()
    fetchCategories()
    fetchBudgets()
    setOnlineStatus(isOnline())

    const cleanup = onOnlineStatusChange((online) => {
      setOnlineStatus(online)
      if (online) {
        syncPendingTransactions().then((result) => {
          if (result.success > 0) {
            toast({
              title: "Synced",
              description: `${result.success} transaction(s) synced successfully.`,
            })
            fetchTransactions()
          }
        })
      }
    })

    return cleanup
  }, [])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/transactions")

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`[v0] API error ${response.status}:`, errorText)
        throw new Error(`Failed to fetch: ${response.status}`)
      }

      const data = await response.json()
      console.log("[v0] Transactions fetched:", data)
      setTransactions(data)
      toast({
        title: "Transactions loaded",
        description: "Your transactions have been loaded successfully.",
      })
    } catch (error) {
      console.error("[v0] Failed to fetch transactions:", error)
      toast({
        title: "Error",
        description: "Failed to load transactions. Please try again.",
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

  const fetchBudgets = async () => {
    try {
      const response = await fetch("/api/budgets")
      if (response.ok) {
        const data = await response.json()
        setBudgets(data)
      }
    } catch (error) {
      console.error("Failed to fetch budgets:", error)
    }
  }

  const handleAddTransaction = async (newTransaction: Omit<Transaction, "id" | "category"> & { category_id: number }) => {
    try {
      setAddingTransaction(true)

      if (!onlineStatus) {
        // Save offline
        await saveTransactionOffline(newTransaction)
        setShowForm(false)
        toast({
          title: "Transaction saved offline",
          description: "Transaction will be synced when you're back online.",
        })
        return
      }

      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTransaction),
      })

      if (response.ok) {
        const data = await response.json()
        setTransactions([data, ...transactions])
        setShowForm(false)
        toast({
          title: "Transaction added",
          description: `${newTransaction.type === "income" ? "Income" : "Expense"} transaction has been added successfully.`,
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to add transaction")
      }
    } catch (error) {
      console.error("Failed to add transaction:", error)
      // Try to save offline if network error
      if (!onlineStatus || (error instanceof Error && error.message.includes("fetch"))) {
        try {
          await saveTransactionOffline(newTransaction)
          toast({
            title: "Transaction saved offline",
            description: "Transaction will be synced when you're back online.",
          })
          setShowForm(false)
          return
        } catch (offlineError) {
          console.error("Failed to save offline:", offlineError)
        }
      }
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add transaction. Please try again.",
        variant: "destructive",
      })
    } finally {
      setAddingTransaction(false)
    }
  }

  const handleExportCSV = () => {
    exportToCSV(filteredTransactions.length > 0 ? filteredTransactions : transactions, "transactions")
    toast({
      title: "Export started",
      description: "CSV file download started.",
    })
  }

  const handleExportPDF = async () => {
    try {
      const income = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
      const expenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)
      const balance = income - expenses

      await exportToPDF(
        filteredTransactions.length > 0 ? filteredTransactions : transactions,
        { income, expenses, balance },
        "transactions"
      )
      toast({
        title: "Export started",
        description: "PDF file download started.",
      })
    } catch (error) {
      console.error("Failed to export PDF:", error)
      toast({
        title: "Error",
        description: "Failed to export PDF. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleShare = () => {
    const income = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
    const expenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)
    const balance = income - expenses

    shareTransactions(
      filteredTransactions.length > 0 ? filteredTransactions : transactions,
      { income, expenses, balance }
    )
  }

  const handleDeleteTransaction = async (id: number) => {
    try {
      setDeletingTransactionIds((prev) => new Set(prev).add(id))
      const response = await fetch(`/api/transactions/${id}`, { method: "DELETE" })
      if (response.ok) {
        const deletedTransaction = transactions.find((t) => t.id === id)
        setTransactions(transactions.filter((t) => t.id !== id))
        toast({
          title: "Transaction deleted",
          description: "Transaction has been deleted successfully.",
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to delete transaction")
      }
    } catch (error) {
      console.error("Failed to delete transaction:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete transaction. Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeletingTransactionIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
  }

  const income = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)

  const expenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)

  const balance = income - expenses

  // Data for charts
  const categoryData = transactions.reduce(
    (acc, t) => {
      const categoryName = t.category?.name || "Unknown"
      const existing = acc.find((item) => item.category === categoryName && item.type === t.type)
      if (existing) {
        existing.amount += t.amount
      } else {
        acc.push({ category: categoryName, amount: t.amount, type: t.type })
      }
      return acc
    },
    [] as Array<{ category: string; amount: number; type: string }>,
  )

  const monthlyData = transactions
    .reduce(
      (acc, t) => {
        const month = new Date(t.date).toLocaleDateString("en-US", { year: "2-digit", month: "short" })
        const existing = acc.find((item) => item.month === month)
        if (existing) {
          if (t.type === "income") existing.income += t.amount
          else existing.expense += t.amount
        } else {
          acc.push({
            month,
            income: t.type === "income" ? t.amount : 0,
            expense: t.type === "expense" ? t.amount : 0,
          })
        }
        return acc
      },
      [] as Array<{ month: string; income: number; expense: number }>,
    )
    .reverse()

  // Calculate budget spending
  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()
  const budgetSpending = budgets.reduce((acc, budget) => {
    const spent = transactions
      .filter(
        (t) =>
          t.category_id === budget.category_id &&
          t.type === "expense" &&
          new Date(t.date).getMonth() + 1 === budget.month &&
          new Date(t.date).getFullYear() === budget.year
      )
      .reduce((sum, t) => sum + t.amount, 0)
    acc[budget.id] = spent
    return acc
  }, {} as Record<number, number>)

  const COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6"]

  return (
    <main className="min-h-screen bg-background pb-20 md:pb-8">
      <div className="container mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Income & Expense Tracker</h1>
              <p className="text-muted-foreground text-sm md:text-base">Track and manage your finances with ease</p>
            </div>
            <div className="flex items-center gap-2">
              {onlineStatus ? (
                <Wifi className="w-5 h-5 text-green-500" title="Online" />
              ) : (
                <WifiOff className="w-5 h-5 text-red-500" title="Offline" />
              )}
            </div>
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:flex gap-2 mb-8 overflow-x-auto pb-2">
          <Button variant={activeTab === "overview" ? "default" : "outline"} onClick={() => setActiveTab("overview")}>
            Overview
          </Button>
          <Button variant={activeTab === "monthly" ? "default" : "outline"} onClick={() => setActiveTab("monthly")}>
            Monthly Report
          </Button>
          <Button variant={activeTab === "yearly" ? "default" : "outline"} onClick={() => setActiveTab("yearly")}>
            Yearly Report
          </Button>
          <Button
            variant={activeTab === "categories" ? "default" : "outline"}
            onClick={() => setActiveTab("categories")}
          >
            Categories
          </Button>
          <Button
            variant={activeTab === "budgets" ? "default" : "outline"}
            onClick={() => setActiveTab("budgets")}
          >
            Budgets
          </Button>
          <Button
            variant={activeTab === "recurring" ? "default" : "outline"}
            onClick={() => setActiveTab("recurring")}
          >
            Recurring
          </Button>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <>
            {/* Budget Cards */}
            {budgets.filter((b) => b.month === currentMonth && b.year === currentYear).length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4">Current Month Budgets</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {budgets
                    .filter((b) => b.month === currentMonth && b.year === currentYear)
                    .map((budget) => (
                      <BudgetCard
                        key={budget.id}
                        budget={budget}
                        spent={budgetSpending[budget.id] || 0}
                      />
                    ))}
                </div>
              </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mb-8">
              <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
                <CardHeader className="pb-2">
                  <CardDescription className="text-green-700 dark:text-green-300 text-xs md:text-sm">
                    Total Income
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400">
                    ₹{income.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-red-200 dark:border-red-800">
                <CardHeader className="pb-2">
                  <CardDescription className="text-red-700 dark:text-red-300 text-xs md:text-sm">
                    Total Expenses
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-red-600 dark:text-red-400">
                    ₹{expenses.toFixed(2)}
                  </p>
                </CardContent>
              </Card>

              <Card
                className={`bg-gradient-to-br ${balance >= 0 ? "from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800" : "from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800"}`}
              >
                <CardHeader className="pb-2">
                  <CardDescription
                    className={
                      balance >= 0
                        ? "text-blue-700 dark:text-blue-300 text-xs md:text-sm"
                        : "text-orange-700 dark:text-orange-300 text-xs md:text-sm"
                    }
                  >
                    Balance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p
                    className={`text-2xl md:text-3xl font-bold ${balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}`}
                  >
                    ₹{balance.toFixed(2)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 mb-8">
              {monthlyData.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg md:text-xl">Monthly Trend</CardTitle>
                    <CardDescription className="text-xs md:text-sm">Income vs Expenses over time</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} />
                        <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {categoryData.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg md:text-xl">Category Breakdown</CardTitle>
                    <CardDescription className="text-xs md:text-sm">Distribution by category</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          outerRadius={60}
                          label={{ fontSize: 12 }}
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Transactions Section */}
            <Card>
              <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3">
                <div>
                  <CardTitle className="text-lg md:text-xl">Transactions</CardTitle>
                  <CardDescription className="text-xs md:text-sm">
                    View and manage all your transactions
                  </CardDescription>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    className="gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">CSV</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportPDF}
                    className="gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">PDF</span>
                  </Button>
                  {isMobile && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleShare}
                      className="gap-2"
                    >
                      <Share2 className="w-4 h-4" />
                    </Button>
                  )}
                  <Button onClick={() => setShowForm(!showForm)} size="sm" className="w-full sm:w-auto">
                    {showForm ? "Cancel" : "Add Transaction"}
                  </Button>
                </div>
              </CardHeader>

              {showForm && (
                <div className="px-4 md:px-6 py-4 border-t border-border">
                  <TransactionForm onSubmit={handleAddTransaction} isLoading={addingTransaction} />
                </div>
              )}

              <CardContent>
                {/* Search and Filters */}
                <div className="mb-4">
                  <SearchFilters
                    transactions={transactions}
                    categories={categories}
                    onFilteredTransactionsChange={setFilteredTransactions}
                  />
                </div>

                {loading ? (
                  <p className="text-center text-muted-foreground text-sm">Loading transactions...</p>
                ) : (filteredTransactions.length > 0 ? filteredTransactions : transactions).length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm">
                    No transactions yet. Add one to get started!
                  </p>
                ) : isMobile ? (
                  <TransactionListMobile
                    transactions={filteredTransactions.length > 0 ? filteredTransactions : transactions}
                    onDelete={handleDeleteTransaction}
                    deletingIds={deletingTransactionIds}
                  />
                ) : (
                  <TransactionList
                    transactions={filteredTransactions.length > 0 ? filteredTransactions : transactions}
                    onDelete={handleDeleteTransaction}
                    deletingIds={deletingTransactionIds}
                  />
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Monthly Report Tab */}
        {activeTab === "monthly" && <MonthlyReport transactions={transactions} />}

        {/* Yearly Report Tab */}
        {activeTab === "yearly" && <YearlyReport transactions={transactions} />}

        {/* Categories Tab */}
        {activeTab === "categories" && <CategoryManager />}

        {/* Budgets Tab */}
        {activeTab === "budgets" && <BudgetManager />}

        {/* Recurring Transactions Tab */}
        {activeTab === "recurring" && <RecurringTransactions />}
      </div>

      {/* Mobile Navigation */}
      <MobileNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAddClick={() => setShowForm(!showForm)}
      />

      {/* Floating Action Button */}
      <FloatingActionButton onClick={() => setShowForm(!showForm)} isFormOpen={showForm} />
    </main>
  )
}
