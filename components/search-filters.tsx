"use client"

import { useState, useEffect, useMemo } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { X, Search, Filter, Calendar } from "lucide-react"
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from "date-fns"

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

interface SearchFiltersProps {
  transactions: Transaction[]
  categories: Category[]
  onFilteredTransactionsChange: (filtered: Transaction[]) => void
}

export default function SearchFilters({
  transactions,
  categories,
  onFilteredTransactionsChange,
}: SearchFiltersProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all")
  const [selectedCategories, setSelectedCategories] = useState<number[]>([])
  const [dateRange, setDateRange] = useState<{ start: string; end: string } | null>(null)
  const [amountRange, setAmountRange] = useState<{ min: string; max: string }>({ min: "", max: "" })
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Apply filters
  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions]

    // Search filter
    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase()
      filtered = filtered.filter(
        (t) =>
          t.description?.toLowerCase().includes(query) ||
          t.category?.name.toLowerCase().includes(query) ||
          t.amount.toString().includes(query)
      )
    }

    // Type filter
    if (filterType !== "all") {
      filtered = filtered.filter((t) => t.type === filterType)
    }

    // Category filter
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((t) => selectedCategories.includes(t.category_id))
    }

    // Date range filter
    if (dateRange?.start && dateRange?.end) {
      filtered = filtered.filter((t) => {
        const transactionDate = new Date(t.date)
        const start = new Date(dateRange.start)
        const end = new Date(dateRange.end)
        return transactionDate >= start && transactionDate <= end
      })
    }

    // Amount range filter
    if (amountRange.min) {
      const min = Number.parseFloat(amountRange.min)
      if (!Number.isNaN(min)) {
        filtered = filtered.filter((t) => t.amount >= min)
      }
    }
    if (amountRange.max) {
      const max = Number.parseFloat(amountRange.max)
      if (!Number.isNaN(max)) {
        filtered = filtered.filter((t) => t.amount <= max)
      }
    }

    return filtered
  }, [transactions, debouncedSearch, filterType, selectedCategories, dateRange, amountRange])

  useEffect(() => {
    onFilteredTransactionsChange(filteredTransactions)
  }, [filteredTransactions, onFilteredTransactionsChange])

  const handleCategoryToggle = (categoryId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId]
    )
  }

  const handleDatePreset = (preset: "today" | "week" | "month" | "year") => {
    const today = new Date()
    let start: Date
    let end: Date = today

    switch (preset) {
      case "today":
        start = today
        break
      case "week":
        start = startOfWeek(today)
        end = endOfWeek(today)
        break
      case "month":
        start = startOfMonth(today)
        end = endOfMonth(today)
        break
      case "year":
        start = startOfYear(today)
        end = endOfYear(today)
        break
    }

    setDateRange({
      start: format(start, "yyyy-MM-dd"),
      end: format(end, "yyyy-MM-dd"),
    })
  }

  const clearFilters = () => {
    setSearchQuery("")
    setFilterType("all")
    setSelectedCategories([])
    setDateRange(null)
    setAmountRange({ min: "", max: "" })
  }

  const hasActiveFilters =
    debouncedSearch ||
    filterType !== "all" ||
    selectedCategories.length > 0 ||
    dateRange ||
    amountRange.min ||
    amountRange.max

  const activeFilterCount =
    (filterType !== "all" ? 1 : 0) +
    selectedCategories.length +
    (dateRange ? 1 : 0) +
    (amountRange.min ? 1 : 0) +
    (amountRange.max ? 1 : 0)

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search transactions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Button and Active Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[80vh]">
            <SheetHeader>
              <SheetTitle>Filter Transactions</SheetTitle>
              <SheetDescription>Apply filters to find specific transactions</SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-6 overflow-y-auto pb-4">
              {/* Type Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Type</label>
                <div className="flex gap-2">
                  <Button
                    variant={filterType === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterType("all")}
                    className="flex-1"
                  >
                    All
                  </Button>
                  <Button
                    variant={filterType === "income" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterType("income")}
                    className="flex-1"
                  >
                    Income
                  </Button>
                  <Button
                    variant={filterType === "expense" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterType("expense")}
                    className="flex-1"
                  >
                    Expense
                  </Button>
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Categories</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <Button
                      key={cat.id}
                      variant={selectedCategories.includes(cat.id) ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleCategoryToggle(cat.id)}
                      className="gap-2"
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Date Range Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Date Range</label>
                <div className="space-y-3">
                  <div className="flex gap-2 flex-wrap">
                    <Button variant="outline" size="sm" onClick={() => handleDatePreset("today")}>
                      Today
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDatePreset("week")}>
                      This Week
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDatePreset("month")}>
                      This Month
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDatePreset("year")}>
                      This Year
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">Start Date</label>
                      <Input
                        type="date"
                        value={dateRange?.start || ""}
                        onChange={(e) =>
                          setDateRange((prev) => ({
                            start: e.target.value,
                            end: prev?.end || "",
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">End Date</label>
                      <Input
                        type="date"
                        value={dateRange?.end || ""}
                        onChange={(e) =>
                          setDateRange((prev) => ({
                            start: prev?.start || "",
                            end: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Amount Range Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Amount Range</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Min Amount</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        ₹
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        value={amountRange.min}
                        onChange={(e) => setAmountRange((prev) => ({ ...prev, min: e.target.value }))}
                        placeholder="0.00"
                        className="pl-7"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Max Amount</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        ₹
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        value={amountRange.max}
                        onChange={(e) => setAmountRange((prev) => ({ ...prev, max: e.target.value }))}
                        placeholder="0.00"
                        className="pl-7"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters} className="w-full">
                  Clear All Filters
                </Button>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <>
            {filterType !== "all" && (
              <Badge variant="secondary" className="gap-1">
                {filterType}
                <button
                  onClick={() => setFilterType("all")}
                  className="ml-1 hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {selectedCategories.map((catId) => {
              const cat = categories.find((c) => c.id === catId)
              return cat ? (
                <Badge key={catId} variant="secondary" className="gap-1">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  {cat.name}
                  <button
                    onClick={() => handleCategoryToggle(catId)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ) : null
            })}
            {dateRange && (
              <Badge variant="secondary" className="gap-1">
                <Calendar className="w-3 h-3" />
                {format(new Date(dateRange.start), "MMM d")} - {format(new Date(dateRange.end), "MMM d")}
                <button
                  onClick={() => setDateRange(null)}
                  className="ml-1 hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {(amountRange.min || amountRange.max) && (
              <Badge variant="secondary" className="gap-1">
                ₹{amountRange.min || "0"} - ₹{amountRange.max || "∞"}
                <button
                  onClick={() => setAmountRange({ min: "", max: "" })}
                  className="ml-1 hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </>
        )}
      </div>
    </div>
  )
}

