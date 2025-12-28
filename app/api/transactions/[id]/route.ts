import { createClient } from "@/lib/supabase/server"

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { error } = await supabase.from("transactions").delete().eq("id", Number.parseInt(id))

    if (error) {
      console.error("Supabase error:", error)
      return Response.json({ error: "Failed to delete transaction" }, { status: 500 })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error("[v0] DELETE /api/transactions/[id] error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
