import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("recurring_transactions")
      .select(`
        *,
        categories:category_id (
          id,
          name,
          type,
          color
        )
      `)
      .order("next_date", { ascending: true })

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to fetch recurring transactions" }, { status: 500 })
    }

    // Transform the data to flatten the category object
    const transformedData = (data || []).map((recurring: any) => ({
      ...recurring,
      category: recurring.categories ? {
        id: recurring.categories.id,
        name: recurring.categories.name,
        type: recurring.categories.type,
        color: recurring.categories.color,
      } : null,
    }))

    return Response.json(transformedData)
  } catch (error) {
    console.error("[v0] GET /api/recurring-transactions error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { type, category_id, amount, description, frequency, start_date, end_date } =
      await request.json()

    if (!category_id || !amount || !frequency || !start_date) {
      return Response.json(
        { error: "category_id, amount, frequency, and start_date are required" },
        { status: 400 }
      )
    }

    // Calculate next_date based on frequency and start_date
    const start = new Date(start_date)
    let nextDate = new Date(start)

    switch (frequency) {
      case "daily":
        nextDate.setDate(nextDate.getDate() + 1)
        break
      case "weekly":
        nextDate.setDate(nextDate.getDate() + 7)
        break
      case "monthly":
        nextDate.setMonth(nextDate.getMonth() + 1)
        break
      case "yearly":
        nextDate.setFullYear(nextDate.getFullYear() + 1)
        break
      default:
        return Response.json({ error: "Invalid frequency" }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("recurring_transactions")
      .insert([
        {
          type,
          category_id,
          amount,
          description,
          frequency,
          start_date,
          end_date,
          next_date: nextDate.toISOString().split("T")[0],
          is_active: true,
        },
      ])
      .select(`
        *,
        categories:category_id (
          id,
          name,
          type,
          color
        )
      `)
      .single()

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to create recurring transaction" }, { status: 500 })
    }

    // Transform the data to flatten the category object
    const transformedData = {
      ...data,
      category: data.categories ? {
        id: data.categories.id,
        name: data.categories.name,
        type: data.categories.type,
        color: data.categories.color,
      } : null,
    }

    return Response.json(transformedData, { status: 201 })
  } catch (error) {
    console.error("[v0] POST /api/recurring-transactions error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

