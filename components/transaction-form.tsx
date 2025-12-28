"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

interface TransactionFormProps {
  onSubmit: (transaction: {
    type: "income" | "expense"
    category_id: number
    amount: number
    description: string
    date: string
  }) => void
  isLoading?: boolean
}

interface Category {
  id: number
  name: string
  type: "income" | "expense"
  color: string
}

export default function TransactionForm({ onSubmit, isLoading = false }: TransactionFormProps) {
  const [type, setType] = useState<"income" | "expense">("expense")
  const [categoryId, setCategoryId] = useState<number | "">("")
  const [amount, setAmount] = useState("")
  const [description, setDescription] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    // Reset category when type changes
    setCategoryId("")
  }, [type])

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response = await fetch("/api/categories")
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
      }
    } catch (error) {
      console.error("Failed to fetch categories:", error)
    } finally {
      setLoadingCategories(false)
    }
  }

  const currentCategories = categories.filter((cat) => cat.type === type)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    if (!categoryId || !amount || !date) {
      alert("Please fill in all required fields")
      return
    }

    onSubmit({
      type,
      category_id: Number(categoryId),
      amount: Number.parseFloat(amount),
      description,
      date,
    })

    // Reset form
    setCategoryId("")
    setAmount("")
    setDescription("")
    setDate(new Date().toISOString().split("T")[0])
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Type Selection */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Type</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType("income")}
              className={`flex-1 py-2 px-3 rounded-md font-medium transition-colors ${
                type === "income" ? "bg-green-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex-1 py-2 px-3 rounded-md font-medium transition-colors ${
                type === "expense" ? "bg-red-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              Expense
            </button>
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Amount *</label>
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
        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Category *</label>
          {loadingCategories ? (
            <div className="w-full px-3 py-2 bg-input border border-input rounded-md flex items-center gap-2">
              <Spinner className="w-4 h-4" />
              <span className="text-sm text-muted-foreground">Loading categories...</span>
            </div>
          ) : (
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
              className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              required
              disabled={loadingCategories}
            >
              <option value="">
                {currentCategories.length === 0
                  ? `No ${type} categories available. Add one in Categories tab.`
                  : "Select a category"}
              </option>
              {currentCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Date *</label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Description</label>
        <Input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a note (optional)"
        />
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
        {isLoading ? (
          <>
            <Spinner className="mr-2" />
            Adding...
          </>
        ) : (
          "Add Transaction"
        )}
      </Button>
    </form>
  )
}
