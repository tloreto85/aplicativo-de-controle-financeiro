"use client"

import { useState } from "react"
import { Check, Circle, CircleCheck, Pencil, Plus, Trash2, X } from "lucide-react"
import type { Category, Expense } from "@/lib/types"
import { formatBRL, formatDateShort } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Props {
  title: string
  categories: Category[]
  target: number
  targetLabel: string
  totalIncome: number
  defaultMonth?: string
  onAddExpense: (categoryId: string, expense: Omit<Expense, "id">) => void
  onUpdateExpense: (categoryId: string, expenseId: string, patch: Partial<Omit<Expense, "id">>) => void
  onRemoveExpense: (categoryId: string, expenseId: string) => void
  onRemoveCategory: (id: string) => void
  onEditCategory: (category: Category) => void
}

interface BoardExpense {
  category: Category
  expense: Expense
}

export function ExpenseBoard({
  title,
  categories,
  target,
  targetLabel,
  totalIncome,
  defaultMonth,
  onAddExpense,
  onUpdateExpense,
  onRemoveExpense,
  onRemoveCategory,
  onEditCategory,
}: Props) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "")
  const [name, setName] = useState("")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null)

  const selectedCategoryId = categories.some((category) => category.id === categoryId) ? categoryId : (categories[0]?.id ?? "")
  const rows: BoardExpense[] = categories
    .flatMap((category) => category.expenses.map((expense) => ({ category, expense })))
    .sort((a, b) => (a.expense.date || "").localeCompare(b.expense.date || ""))
  const paidTotal = rows.filter(({ expense }) => expense.paid).reduce((sum, { expense }) => sum + expense.amount, 0)
  const total = rows.reduce((sum, { expense }) => sum + expense.amount, 0)
  const expected = (totalIncome * target) / 100
  const difference = total - expected
  const statusLabel = Math.abs(difference) < 0.01
    ? "Igual ao esperado"
    : difference < 0
      ? "Abaixo do esperado"
      : "Acima do esperado"

  function handleAdd() {
    const value = Number.parseFloat(amount.replace(",", "."))
    if (!selectedCategoryId || !name.trim() || Number.isNaN(value)) return
    onAddExpense(selectedCategoryId, {
      name: name.trim(),
      amount: value,
      date: date || (defaultMonth ? `${defaultMonth}-01` : ""),
      paid: false,
    })
    setName("")
    setAmount("")
    setDate("")
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm" aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/40 px-4 py-4 sm:px-5">
        <div>
          <h2 className="text-base font-semibold text-card-foreground">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{rows.length} {rows.length === 1 ? "despesa" : "despesas"}</p>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Meta por grupo · {targetLabel}</span>
            <span className="text-xs text-muted-foreground">Esperado: <strong className="font-mono text-card-foreground">{formatBRL(expected)}</strong></span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="font-mono text-lg font-bold text-primary">{target}%</span>
            <span role="status" className={`whitespace-nowrap text-[11px] font-semibold ${difference > 0.01 ? "text-destructive" : "text-primary"}`}>
              {statusLabel}
            </span>
          </div>
        </div>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-3" aria-label="Status" />
              <th className="px-3 py-3">Descrição</th>
              <th className="w-48 px-3 py-3">Categoria</th>
              <th className="w-32 px-3 py-3 text-right">Valor</th>
              <th className="w-32 px-3 py-3">Data</th>
              <th className="w-20 px-3 py-3" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ category, expense }) => (
              <ExpenseTableRow
                key={`${category.id}-${expense.id}`}
                category={category}
                expense={expense}
                editing={editingExpenseId === expense.id}
                onEdit={() => setEditingExpenseId(expense.id)}
                onCancel={() => setEditingExpenseId(null)}
                onUpdate={(patch) => {
                  onUpdateExpense(category.id, expense.id, patch)
                  setEditingExpenseId(null)
                }}
                onTogglePaid={() => onUpdateExpense(category.id, expense.id, { paid: !expense.paid })}
                onRemove={() => onRemoveExpense(category.id, expense.id)}
                onEditCategory={() => onEditCategory(category)}
                onRemoveCategory={() => onRemoveCategory(category.id)}
              />
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Nenhuma despesa nesta divisão. Adicione uma abaixo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t border-border bg-secondary/30 p-3 sm:flex-row sm:items-center sm:px-4">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Descrição"
          aria-label={`Descrição da despesa em ${title}`}
          className="h-9 min-w-40 flex-1"
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229 && handleAdd()}
        />
        <Select
          value={selectedCategoryId}
          onValueChange={(value) => value && setCategoryId(value)}
          items={categories.map((category) => ({ value: category.id, label: category.name }))}
        >
          <SelectTrigger className="h-9 w-full sm:w-48" aria-label="Categoria">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Valor"
          aria-label="Valor da despesa"
          inputMode="decimal"
          className="h-9 w-full sm:w-28"
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229 && handleAdd()}
        />
        <Input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-label="Data da despesa"
          className="h-9 w-full sm:w-36"
        />
        <Button size="icon" className="h-9 w-9 shrink-0" onClick={handleAdd} disabled={!categories.length} aria-label={`Adicionar despesa em ${title}`}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs sm:px-5">
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="flex items-center gap-1.5"><CircleCheck className="h-3.5 w-3.5 text-primary" /> Pago <strong className="font-mono text-card-foreground">{formatBRL(paidTotal)}</strong></span>
          <span className="flex items-center gap-1.5"><Circle className="h-3.5 w-3.5" /> Em aberto <strong className="font-mono text-card-foreground">{formatBRL(total - paidTotal)}</strong></span>
        </div>
        <span className="font-semibold text-card-foreground">Total <strong className="ml-2 font-mono text-base">{formatBRL(total)}</strong></span>
      </footer>
    </section>
  )
}

function ExpenseTableRow({
  category,
  expense,
  editing,
  onEdit,
  onCancel,
  onUpdate,
  onTogglePaid,
  onRemove,
  onEditCategory,
  onRemoveCategory,
}: {
  category: Category
  expense: Expense
  editing: boolean
  onEdit: () => void
  onCancel: () => void
  onUpdate: (patch: Partial<Omit<Expense, "id">>) => void
  onTogglePaid: () => void
  onRemove: () => void
  onEditCategory: () => void
  onRemoveCategory: () => void
}) {
  const [name, setName] = useState(expense.name)
  const [amount, setAmount] = useState(String(expense.amount))
  const [date, setDate] = useState(expense.date)
  const [paid, setPaid] = useState(expense.paid)

  function save() {
    const value = Number.parseFloat(amount.replace(",", "."))
    if (!name.trim() || Number.isNaN(value)) return
    onUpdate({ name: name.trim(), amount: value, date, paid })
  }

  return (
    <tr className="border-t border-border/70">
      <td className="px-3 py-2">
        <button type="button" onClick={onTogglePaid} aria-label={expense.paid ? `Marcar ${expense.name} como em aberto` : `Marcar ${expense.name} como pago`} aria-pressed={expense.paid}>
          {expense.paid ? <CircleCheck className="size-4 text-primary" /> : <Circle className="size-4 text-muted-foreground" />}
        </button>
      </td>
      <td className="px-3 py-2">
        {editing ? <Input value={name} onChange={(event) => setName(event.target.value)} className="h-8" aria-label="Descrição" /> : (
          <span className={expense.paid ? "text-muted-foreground line-through" : "text-card-foreground"}>{expense.name}</span>
        )}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden="true" />
          <span className="truncate" title={category.name}>{category.name}</span>
          <button type="button" onClick={onEditCategory} className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground" aria-label={`Editar categoria ${category.name}`}><Pencil className="size-3.5" /></button>
          <button type="button" onClick={onRemoveCategory} className="rounded p-1 text-muted-foreground hover:text-destructive" aria-label={`Remover categoria ${category.name}`}><Trash2 className="size-3.5" /></button>
        </div>
      </td>
      <td className="px-3 py-2 text-right">
        {editing ? <Input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" className="h-8 text-right" aria-label="Valor" /> : <span className="font-mono">{formatBRL(expense.amount)}</span>}
      </td>
      <td className="px-3 py-2">
        {editing ? <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="h-8" aria-label="Data" /> : <span className="text-muted-foreground">{formatDateShort(expense.date)}</span>}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          {editing ? <>
            <button type="button" onClick={save} className="rounded p-1 text-primary hover:bg-primary/10" aria-label="Salvar despesa"><Check className="size-4" /></button>
            <button type="button" onClick={onCancel} className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Cancelar edição"><X className="size-4" /></button>
          </> : <>
            <button type="button" onClick={onEdit} className="rounded p-1 text-muted-foreground hover:text-foreground" aria-label={`Editar despesa ${expense.name}`}><Pencil className="size-4" /></button>
            <button type="button" onClick={onRemove} className="rounded p-1 text-muted-foreground hover:text-destructive" aria-label={`Remover despesa ${expense.name}`}><X className="size-4" /></button>
          </>}
        </div>
      </td>
    </tr>
  )
}
