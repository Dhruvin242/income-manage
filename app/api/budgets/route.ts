import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("budgets")
      .select(`
        *,
        categories:category_id (
          id,
          name,
          type,
          color
        )
      `)
      .order("year", { ascending: false })
      .order("month", { ascending: false })

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to fetch budgets" }, { status: 500 })
    }

    // Transform the data to flatten the category object
    const transformedData = (data || []).map((budget: any) => ({
      ...budget,
      category: budget.categories ? {
        id: budget.categories.id,
        name: budget.categories.name,
        type: budget.categories.type,
        color: budget.categories.color,
      } : null,
    }))

    return Response.json(transformedData)
  } catch (error) {
    console.error("[v0] GET /api/budgets error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { category_id, amount, month, year } = await request.json()

    if (!category_id || !amount || !month || !year) {
      return Response.json(
        { error: "category_id, amount, month, and year are required" },
        { status: 400 }
      )
    }

    if (month < 1 || month > 12) {
      return Response.json({ error: "month must be between 1 and 12" }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("budgets")
      .upsert(
        [{ category_id, amount, month, year }],
        {
          onConflict: "category_id,month,year",
        }
      )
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
      return Response.json({ error: "Failed to create/update budget" }, { status: 500 })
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
    console.error("[v0] POST /api/budgets error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

