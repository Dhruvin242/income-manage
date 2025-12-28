// Export utilities for CSV and PDF generation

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

export function exportToCSV(transactions: Transaction[], filename: string = "transactions") {
  // CSV header
  const headers = ["Date", "Type", "Category", "Amount", "Description"]
  const rows = [headers.join(",")]

  // Add transaction rows
  transactions.forEach((t) => {
    const row = [
      new Date(t.date).toLocaleDateString(),
      t.type,
      t.category?.name || "Unknown",
      t.amount.toFixed(2),
      t.description || "",
    ]
    // Escape commas and quotes in description
    const escapedRow = row.map((cell) => {
      const str = String(cell)
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    })
    rows.push(escapedRow.join(","))
  })

  // Create CSV content
  const csvContent = rows.join("\n")

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `${filename}-${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function exportToPDF(
  transactions: Transaction[],
  summary: { income: number; expenses: number; balance: number },
  filename: string = "transactions"
) {
  // Dynamic import for jsPDF to reduce bundle size
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])

  const doc = new jsPDF()

  // Title
  doc.setFontSize(18)
  doc.text("Income & Expense Report", 14, 20)

  // Summary section
  doc.setFontSize(12)
  doc.text("Summary", 14, 35)
  doc.setFontSize(10)

  const summaryData = [
    ["Total Income", `₹${summary.income.toFixed(2)}`],
    ["Total Expenses", `₹${summary.expenses.toFixed(2)}`],
    ["Balance", `₹${summary.balance.toFixed(2)}`],
  ]

  autoTable(doc, {
    startY: 40,
    head: [["Item", "Amount"]],
    body: summaryData,
    theme: "grid",
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 10 },
  })

  // Transactions table
  const tableData = transactions.map((t) => [
    new Date(t.date).toLocaleDateString(),
    t.type,
    t.category?.name || "Unknown",
    `₹${t.amount.toFixed(2)}`,
    t.description || "-",
  ])

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [["Date", "Type", "Category", "Amount", "Description"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 25 },
      2: { cellWidth: 40 },
      3: { cellWidth: 30, halign: "right" },
      4: { cellWidth: 65 },
    },
  })

  // Footer
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.text(
      `Page ${i} of ${pageCount} • Generated on ${new Date().toLocaleDateString()}`,
      14,
      doc.internal.pageSize.height - 10
    )
  }

  // Save PDF
  doc.save(`${filename}-${new Date().toISOString().split("T")[0]}.pdf`)
}

export function shareTransactions(
  transactions: Transaction[],
  summary: { income: number; expenses: number; balance: number }
) {
  // Create a text summary for sharing
  const summaryText = `Income & Expense Summary\n\n` +
    `Total Income: ₹${summary.income.toFixed(2)}\n` +
    `Total Expenses: ₹${summary.expenses.toFixed(2)}\n` +
    `Balance: ₹${summary.balance.toFixed(2)}\n\n` +
    `Transactions: ${transactions.length}`

  // Use Web Share API if available (mobile)
  if (navigator.share) {
    navigator
      .share({
        title: "Income & Expense Report",
        text: summaryText,
      })
      .catch((error) => {
        console.error("Error sharing:", error)
      })
  } else {
    // Fallback: copy to clipboard
    navigator.clipboard
      .writeText(summaryText)
      .then(() => {
        alert("Summary copied to clipboard!")
      })
      .catch((error) => {
        console.error("Error copying to clipboard:", error)
      })
  }
}

