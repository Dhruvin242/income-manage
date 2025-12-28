import { createClient } from "@/lib/supabase/server"

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from("recurring_transactions")
      .delete()
      .eq("id", params.id)

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to delete recurring transaction" }, { status: 500 })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error("[v0] DELETE /api/recurring-transactions/[id] error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const { type, category_id, amount, description, frequency, start_date, end_date, is_active } =
      await request.json()

    const supabase = await createClient()

    // If updating dates, recalculate next_date
    let updateData: any = {
      type,
      category_id,
      amount,
      description,
      frequency,
      start_date,
      end_date,
      is_active,
      updated_at: new Date().toISOString(),
    }

    if (start_date) {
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
      }

      updateData.next_date = nextDate.toISOString().split("T")[0]
    }

    const { data, error } = await supabase
      .from("recurring_transactions")
      .update(updateData)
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
      return Response.json({ error: "Failed to update recurring transaction" }, { status: 500 })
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
    console.error("[v0] PUT /api/recurring-transactions/[id] error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}

