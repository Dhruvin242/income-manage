"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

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

interface MonthlyReportProps {
  transactions: Transaction[]
}

export default function MonthlyReport({ transactions }: MonthlyReportProps) {
  const monthlyByCategory = transactions.reduce(
    (acc, t) => {
      const month = new Date(t.date).toLocaleDateString("en-US", { year: "numeric", month: "long" })
      const monthKey = new Date(t.date).toISOString().slice(0, 7)

      if (!acc[monthKey]) {
        acc[monthKey] = {
          month,
          monthKey,
          income: 0,
          expense: 0,
          categories: {},
          transactions: { income: [], expense: [] },
        }
      }

      if (t.type === "income") {
        acc[monthKey].income += t.amount
        acc[monthKey].transactions.income.push(t)
      } else {
        acc[monthKey].expense += t.amount
        acc[monthKey].transactions.expense.push(t)
      }

      const categoryName = t.category?.name || "Unknown"
      if (!acc[monthKey].categories[categoryName]) {
        acc[monthKey].categories[categoryName] = { income: 0, expense: 0 }
      }

      if (t.type === "income") {
        acc[monthKey].categories[categoryName].income += t.amount
      } else {
        acc[monthKey].categories[categoryName].expense += t.amount
      }

      return acc
    },
    {} as Record<
      string,
      {
        month: string
        monthKey: string
        income: number
        expense: number
        categories: Record<string, { income: number; expense: number }>
        transactions: { income: Transaction[]; expense: Transaction[] }
      }
    >,
  )

  const sortedMonthly = Object.values(monthlyByCategory)
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map(({ monthKey, ...rest }) => rest)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Monthly Summary</CardTitle>
          <CardDescription>Income and expenses breakdown by month</CardDescription>
        </CardHeader>
        <CardContent>
          {sortedMonthly.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={sortedMonthly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value.toFixed(2)}`} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Income" />
                <Bar dataKey="expense" fill="#ef4444" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-muted-foreground py-8">No data to display</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detailed Monthly Breakdown</CardTitle>
          <CardDescription>Click to expand and see income and expense details for each month</CardDescription>
        </CardHeader>
        <CardContent>
          {sortedMonthly.length > 0 ? (
            <Accordion type="single" collapsible className="w-full">
              {sortedMonthly.map((data) => {
                const balance = data.income - data.expense
                const savingsRate = data.income > 0 ? ((balance / data.income) * 100).toFixed(1) : 0

                return (
                  <AccordionItem key={data.month} value={data.month}>
                    <AccordionTrigger className="hover:no-underline p-2 md:p-0">
                      <div className="flex flex-col sm:flex-row w-full items-start sm:items-center justify-between gap-2 sm:gap-4 pr-2 md:pr-4">
                        <span className="font-semibold text-sm md:text-base">{data.month}</span>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 text-xs md:text-sm">
                          <div>
                            <span className="text-muted-foreground">Income: </span>
                            <span className="font-semibold text-green-600 dark:text-green-400">
                              ₹{data.income.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Expenses: </span>
                            <span className="font-semibold text-red-600 dark:text-red-400">
                              ₹{data.expense.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Balance: </span>
                            <span
                              className={`font-semibold ${balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}`}
                            >
                              ₹{balance.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-4 md:space-y-6 pt-4">
                        {/* Income Section */}
                        <div>
                          <h4 className="font-semibold text-green-600 dark:text-green-400 mb-3 flex items-center gap-2 text-sm md:text-base">
                            <span className="w-2 h-2 rounded-full bg-green-600 dark:bg-green-400" />
                            Income (₹{data.income.toFixed(2)})
                          </h4>
                          {data.transactions.income.length > 0 ? (
                            <div className="space-y-2 pl-3 md:pl-4 border-l-2 border-green-200 dark:border-green-900">
                              {data.transactions.income.map((t) => (
                                <div
                                  key={t.id}
                                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-2 gap-2"
                                >
                                  <div>
                                    <p className="font-medium text-xs md:text-sm">{t.category?.name || "Unknown"}</p>
                                    <p className="text-xs text-muted-foreground">{t.description || "No description"}</p>
                                  </div>
                                  <span className="font-semibold text-green-600 dark:text-green-400 whitespace-nowrap">
                                    +₹{t.amount.toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs md:text-sm text-muted-foreground pl-4">No income for this month</p>
                          )}
                        </div>

                        {/* Expenses Section */}
                        <div>
                          <h4 className="font-semibold text-red-600 dark:text-red-400 mb-3 flex items-center gap-2 text-sm md:text-base">
                            <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-red-400" />
                            Expenses (₹{data.expense.toFixed(2)})
                          </h4>
                          {data.transactions.expense.length > 0 ? (
                            <div className="space-y-2 pl-3 md:pl-4 border-l-2 border-red-200 dark:border-red-900">
                              {data.transactions.expense.map((t) => (
                                <div
                                  key={t.id}
                                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-2 gap-2"
                                >
                                  <div>
                                    <p className="font-medium text-xs md:text-sm">{t.category?.name || "Unknown"}</p>
                                    <p className="text-xs text-muted-foreground">{t.description || "No description"}</p>
                                  </div>
                                  <span className="font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
                                    -₹{t.amount.toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs md:text-sm text-muted-foreground pl-4">No expenses for this month</p>
                          )}
                        </div>

                        {/* Summary Stats */}
                        <div className="grid grid-cols-3 gap-2 md:gap-4 pt-4 border-t border-border">
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Balance</p>
                            <p
                              className={`text-sm md:text-lg font-bold ${balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}`}
                            >
                              ₹{balance.toFixed(2)}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Savings Rate</p>
                            <p className="text-sm md:text-lg font-bold text-muted-foreground">{savingsRate}%</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Transactions</p>
                            <p className="text-sm md:text-lg font-bold text-muted-foreground">
                              {data.transactions.income.length + data.transactions.expense.length}
                            </p>
                          </div>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          ) : (
            <p className="text-center text-muted-foreground py-8">No data to display</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
