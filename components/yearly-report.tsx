"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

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

interface YearlyReportProps {
  transactions: Transaction[]
}

export default function YearlyReport({ transactions }: YearlyReportProps) {
  const yearlyData = transactions.reduce(
    (acc, t) => {
      const year = new Date(t.date).getFullYear().toString()

      if (!acc[year]) {
        acc[year] = { year, income: 0, expense: 0, categories: {} }
      }

      if (t.type === "income") {
        acc[year].income += t.amount
      } else {
        acc[year].expense += t.amount
      }

      const categoryName = t.category?.name || "Unknown"
      if (!acc[year].categories[categoryName]) {
        acc[year].categories[categoryName] = { income: 0, expense: 0, count: 0 }
      }

      if (t.type === "income") {
        acc[year].categories[categoryName].income += t.amount
      } else {
        acc[year].categories[categoryName].expense += t.amount
      }
      acc[year].categories[categoryName].count += 1

      return acc
    },
    {} as Record<
      string,
      {
        year: string
        income: number
        expense: number
        categories: Record<string, { income: number; expense: number; count: number }>
      }
    >,
  )

  const sortedYearly = Object.values(yearlyData).sort((a, b) => a.year.localeCompare(b.year))

  // Get top categories for current year
  const currentYear = new Date().getFullYear().toString()
  const currentYearData = yearlyData[currentYear]
  const topCategories = currentYearData
    ? Object.entries(currentYearData.categories)
        .map(([name, data]) => ({
          name,
          amount: data.income + data.expense,
          type: data.income > data.expense ? "income" : "expense",
          count: data.count,
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5)
    : []

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Yearly Summary</CardTitle>
          <CardDescription>Year-over-year financial comparison</CardDescription>
        </CardHeader>
        <CardContent>
          {sortedYearly.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={sortedYearly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `₹${value.toFixed(2)}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} name="Expenses" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-muted-foreground py-8">No data to display</p>
          )}
        </CardContent>
      </Card>

      {/* Yearly Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Annual Summary Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base md:text-lg">Annual Summary</CardTitle>
            <CardDescription className="text-xs md:text-sm">Statistics by year</CardDescription>
          </CardHeader>
          <CardContent>
            {sortedYearly.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2 font-semibold text-muted-foreground">Year</th>
                      <th className="text-right py-2 px-2 font-semibold text-muted-foreground text-xs">Income</th>
                      <th className="text-right py-2 px-2 font-semibold text-muted-foreground text-xs">Expense</th>
                      <th className="text-right py-2 px-2 font-semibold text-muted-foreground text-xs">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedYearly.map((data) => {
                      const balance = data.income - data.expense
                      return (
                        <tr key={data.year} className="border-b border-border hover:bg-muted/50">
                          <td className="py-2 px-2 font-medium">{data.year}</td>
                          <td className="py-2 px-2 text-right text-green-600 dark:text-green-400 text-xs">
                            ₹{data.income.toFixed(0)}
                          </td>
                          <td className="py-2 px-2 text-right text-red-600 dark:text-red-400 text-xs">
                            ₹{data.expense.toFixed(0)}
                          </td>
                          <td
                            className={`py-2 px-2 text-right font-semibold text-xs ${balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}`}
                          >
                            ₹{balance.toFixed(0)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4 text-xs md:text-sm">No data to display</p>
            )}
          </CardContent>
        </Card>

        {/* Top Categories */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base md:text-lg">Top Categories ({currentYear})</CardTitle>
            <CardDescription className="text-xs md:text-sm">Most active transaction categories</CardDescription>
          </CardHeader>
          <CardContent>
            {topCategories.length > 0 ? (
              <div className="space-y-2 md:space-y-3">
                {topCategories.map((cat, index) => (
                  <div
                    key={cat.name}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs md:text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <span className="font-medium">{cat.name}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">({cat.count})</span>
                    <span className="font-semibold whitespace-nowrap">₹{cat.amount.toFixed(0)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4 text-xs md:text-sm">No categories yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
