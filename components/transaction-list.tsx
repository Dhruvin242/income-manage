"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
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
import { Spinner } from "@/components/ui/spinner"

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

interface TransactionListProps {
  transactions: Transaction[]
  onDelete: (id: number) => void
  deletingIds?: Set<number>
}

export default function TransactionList({ transactions, onDelete, deletingIds = new Set() }: TransactionListProps) {
  return (
    <div className="overflow-x-auto -mx-4 md:mx-0">
      <table className="w-full text-xs md:text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs">Date</th>
            <th className="text-left py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs">Type</th>
            <th className="text-left py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs hidden sm:table-cell">
              Category
            </th>
            <th className="text-left py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs hidden md:table-cell">
              Description
            </th>
            <th className="text-right py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs">Amount</th>
            <th className="text-center py-3 px-3 md:px-4 font-semibold text-muted-foreground text-xs">Action</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id} className="border-b border-border hover:bg-muted/50 transition-colors">
              <td className="py-3 px-3 md:px-4 text-xs md:text-sm">
                {new Date(transaction.date).toLocaleDateString()}
              </td>
              <td className="py-3 px-3 md:px-4">
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    transaction.type === "income"
                      ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200"
                      : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200"
                  }`}
                >
                  {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                </span>
              </td>
              <td className="py-3 px-3 md:px-4 font-medium text-xs md:text-sm hidden sm:table-cell">
                {transaction.category?.name || "Unknown"}
              </td>
              <td className="py-3 px-3 md:px-4 text-muted-foreground text-xs hidden md:table-cell">
                {transaction.description || "-"}
              </td>
              <td
                className={`py-3 px-3 md:px-4 text-right font-semibold text-xs md:text-sm ${transaction.type === "income" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
              >
                {transaction.type === "income" ? "+" : "-"}₹{transaction.amount.toFixed(2)}
              </td>
              <td className="py-3 px-3 md:px-4 text-center">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={deletingIds.has(transaction.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      {deletingIds.has(transaction.id) ? (
                        <Spinner className="w-3 h-3 md:w-4 md:h-4" />
                      ) : (
                        <Trash2 className="w-3 h-3 md:w-4 md:h-4" />
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this {transaction.type} transaction?
                        <br />
                        <br />
                        <strong>Category:</strong> {transaction.category?.name || "Unknown"}
                        <br />
                        <strong>Amount:</strong> ₹{transaction.amount.toFixed(2)}
                        <br />
                        <strong>Date:</strong> {new Date(transaction.date).toLocaleDateString()}
                        {transaction.description && (
                          <>
                            <br />
                            <strong>Description:</strong> {transaction.description}
                          </>
                        )}
                        <br />
                        <br />
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => onDelete(transaction.id)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
