import { NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const format = searchParams.get("format") || "csv"
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const supabase = await createClient()

    let query = supabase
      .from("transactions")
      .select(`
        *,
        categories:category_id (
          id,
          name,
          type,
          color
        )
      `)
      .order("date", { ascending: false })

    // Apply date filters if provided
    if (startDate) {
      query = query.gte("date", startDate)
    }
    if (endDate) {
      query = query.lte("date", endDate)
    }

    const { data, error } = await query

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to fetch transactions" }, { status: 500 })
    }

    // Transform the data
    const transactions = (data || []).map((transaction: any) => ({
      ...transaction,
      category: transaction.categories ? {
        id: transaction.categories.id,
        name: transaction.categories.name,
        type: transaction.categories.type,
        color: transaction.categories.color,
      } : null,
    }))

    // Calculate summary
    const income = transactions
      .filter((t: any) => t.type === "income")
      .reduce((sum: number, t: any) => sum + t.amount, 0)
    const expenses = transactions
      .filter((t: any) => t.type === "expense")
      .reduce((sum: number, t: any) => sum + t.amount, 0)
    const balance = income - expenses

    if (format === "csv") {
      // Generate CSV
      const headers = ["Date", "Type", "Category", "Amount", "Description"]
      const rows = [headers.join(",")]

      transactions.forEach((t: any) => {
        const row = [
          new Date(t.date).toLocaleDateString(),
          t.type,
          t.category?.name || "Unknown",
          t.amount.toFixed(2),
          t.description || "",
        ]
        const escapedRow = row.map((cell) => {
          const str = String(cell)
          if (str.includes(",") || str.includes('"') || str.includes("\n")) {
            return `"${str.replace(/"/g, '""')}"`
          }
          return str
        })
        rows.push(escapedRow.join(","))
      })

      const csvContent = rows.join("\n")

      return new Response(csvContent, {
        headers: {
          "Content-Type": "text/csv;charset=utf-8",
          "Content-Disposition": `attachment; filename="transactions-${new Date().toISOString().split("T")[0]}.csv"`,
        },
      })
    } else {
      // Return JSON for client-side PDF generation
      return Response.json({
        transactions,
        summary: { income, expenses, balance },
      })
    }
  } catch (error) {
    console.error("[v0] GET /api/export error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

