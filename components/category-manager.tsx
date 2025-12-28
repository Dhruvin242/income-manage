"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Spinner } from "@/components/ui/spinner"

interface Category {
  id: number
  name: string
  type: "income" | "expense"
  color: string
}

export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([])
  const [newCategory, setNewCategory] = useState("")
  const [selectedType, setSelectedType] = useState<"income" | "expense">("expense")
  const [loading, setLoading] = useState(true)
  const [addingCategory, setAddingCategory] = useState(false)
  const [deletingCategoryIds, setDeletingCategoryIds] = useState<Set<number>>(new Set())
  const [selectedColor, setSelectedColor] = useState("#3b82f6")
  const { toast } = useToast()

  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"]

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/categories")
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
        toast({
          title: "Categories loaded",
          description: "Your categories have been loaded successfully.",
        })
      } else {
        throw new Error("Failed to fetch categories")
      }
    } catch (error) {
      console.error("Failed to fetch categories:", error)
      toast({
        title: "Error",
        description: "Failed to load categories. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCategory.trim() || addingCategory) return

    try {
      setAddingCategory(true)
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory, type: selectedType, color: selectedColor }),
      })

      if (response.ok) {
        const data = await response.json()
        setCategories([...categories, data])
        setNewCategory("")
        setSelectedColor("#3b82f6")
        toast({
          title: "Category added",
          description: `${selectedType === "income" ? "Income" : "Expense"} category "${newCategory}" has been added successfully.`,
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to add category")
      }
    } catch (error) {
      console.error("Failed to add category:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add category. Please try again.",
        variant: "destructive",
      })
    } finally {
      setAddingCategory(false)
    }
  }

  const handleDeleteCategory = async (id: number) => {
    try {
      setDeletingCategoryIds((prev) => new Set(prev).add(id))
      const response = await fetch(`/api/categories/${id}`, { method: "DELETE" })
      if (response.ok) {
        const deletedCategory = categories.find((c) => c.id === id)
        setCategories(categories.filter((c) => c.id !== id))
        toast({
          title: "Category deleted",
          description: `Category "${deletedCategory?.name}" has been deleted successfully.`,
        })
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || "Failed to delete category")
      }
    } catch (error) {
      console.error("Failed to delete category:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete category. Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeletingCategoryIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
  }

  const incomeCategories = categories.filter((c) => c.type === "income")
  const expenseCategories = categories.filter((c) => c.type === "expense")

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage Categories</CardTitle>
        <CardDescription>Create and manage your custom transaction categories</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add Category Form */}
        <form onSubmit={handleAddCategory} className="space-y-4 p-4 bg-muted rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Category Name</label>
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="e.g., Groceries, Rent..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Type</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as "income" | "expense")}
                className="w-full px-3 py-2 bg-input border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Color</label>
            <div className="flex gap-2 flex-wrap">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full border-2 ${selectedColor === color ? "border-foreground" : "border-transparent"}`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={addingCategory}>
            {addingCategory ? (
              <>
                <Spinner className="mr-2" />
                Adding...
              </>
            ) : (
              "Add Category"
            )}
          </Button>
        </form>

        {/* Categories List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Income Categories */}
          <div>
            <h3 className="font-semibold text-green-600 dark:text-green-400 mb-3">Income Categories</h3>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : incomeCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No income categories</p>
            ) : (
              <div className="space-y-2">
                {incomeCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-2 bg-muted rounded-md hover:bg-muted/80 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div>
                      <span className="text-sm font-medium">{cat.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(cat.id)}
                      disabled={deletingCategoryIds.has(cat.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      {deletingCategoryIds.has(cat.id) ? (
                        <Spinner className="w-4 h-4" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expense Categories */}
          <div>
            <h3 className="font-semibold text-red-600 dark:text-red-400 mb-3">Expense Categories</h3>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : expenseCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expense categories</p>
            ) : (
              <div className="space-y-2">
                {expenseCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-2 bg-muted rounded-md hover:bg-muted/80 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div>
                      <span className="text-sm font-medium">{cat.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCategory(cat.id)}
                      disabled={deletingCategoryIds.has(cat.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      {deletingCategoryIds.has(cat.id) ? (
                        <Spinner className="w-4 h-4" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
