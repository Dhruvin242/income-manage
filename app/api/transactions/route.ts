import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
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

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to fetch transactions" }, { status: 500 })
    }

    // Transform the data to flatten the category object
    const transformedData = (data || []).map((transaction: any) => ({
      ...transaction,
      category: transaction.categories ? {
        id: transaction.categories.id,
        name: transaction.categories.name,
        type: transaction.categories.type,
        color: transaction.categories.color,
      } : null,
    }))

    return Response.json(transformedData)
  } catch (error) {
    console.error("[v0] GET /api/transactions error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { type, category_id, amount, description, date } = await request.json()

    if (!category_id) {
      return Response.json({ error: "category_id is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("transactions")
      .insert([{ type, category_id, amount, description, date }])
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
      return Response.json({ error: "Failed to create transaction" }, { status: 500 })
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
    console.error("[v0] POST /api/transactions error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
