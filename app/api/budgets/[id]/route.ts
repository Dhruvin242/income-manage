import { createClient } from "@/lib/supabase/server"

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = await createClient()
    const { error } = await supabase.from("budgets").delete().eq("id", params.id)

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to delete budget" }, { status: 500 })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error("[v0] DELETE /api/budgets/[id] error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const { amount, month, year } = await request.json()

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("budgets")
      .update({ amount, month, year, updated_at: new Date().toISOString() })
      .eq("id", params.id)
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
      return Response.json({ error: "Failed to update budget" }, { status: 500 })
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

    return Response.json(transformedData)
  } catch (error) {
    console.error("[v0] PUT /api/budgets/[id] error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

