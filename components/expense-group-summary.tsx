import type { Bucket, Category } from "@/lib/types"
import { BUCKET_COLORS, BUCKETS } from "@/lib/types"
import { formatBRL } from "@/lib/format"
import { Progress } from "@/components/ui/progress"

interface Props {
  categories: Category[]
  labels: Record<Bucket, string>
  targets: Record<Bucket, number>
  totalIncome: number
}

export function ExpenseGroupSummary({ categories, labels, targets, totalIncome }: Props) {
  return (
    <section aria-label="Resumo estimado e consolidado por grupo" className="border-b border-border">
      <header className="bg-primary px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-primary-foreground sm:text-sm">
        Consolidado — Regra {BUCKETS.map((bucket) => `${targets[bucket]}%`).join(" · ")}
      </header>
      <div className="overflow-x-auto px-3 py-3 sm:px-5 sm:py-4">
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[11px]">
              <th className="pb-2 pr-3">Grupo</th>
              <th className="w-28 px-2 pb-2 text-right">Estimativa</th>
              <th className="w-28 px-2 pb-2 text-right">Consolidado</th>
              <th className="w-24 pb-2 pl-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {BUCKETS.map((bucket) => {
              const groupCategories = categories.filter((category) => category.bucket === bucket)
              const expenses = groupCategories.flatMap((category) => category.expenses)
              const estimated = expenses.filter((expense) => !expense.paid).reduce((sum, expense) => sum + expense.amount, 0)
              const consolidated = expenses.filter((expense) => expense.paid).reduce((sum, expense) => sum + expense.amount, 0)
              const spent = estimated + consolidated
              const budget = (targets[bucket] / 100) * totalIncome
              const withinBudget = spent <= budget + 0.001
              const percent = budget > 0 ? Math.round((spent / budget) * 100) : 0

              return (
                <tr key={bucket} className="border-b border-border/70 last:border-b-0">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: BUCKET_COLORS[bucket] }} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-card-foreground sm:text-sm">{labels[bucket]}</p>
                        <p className="text-[10px] text-muted-foreground sm:text-xs">{targets[bucket]}% · {formatBRL(budget)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-xs text-muted-foreground sm:text-sm">{formatBRL(estimated)}</td>
                  <td className="px-2 py-2.5 text-right font-mono text-xs font-semibold text-card-foreground sm:text-sm">{formatBRL(consolidated)}</td>
                  <td className="py-2.5 pl-2 text-right">
                    <span className={`text-[11px] font-semibold ${withinBudget ? "text-primary" : "text-destructive"}`}>
                      {withinBudget ? "Ok" : "Acima"}
                    </span>
                    <div className="mt-1 flex items-center justify-end gap-1.5">
                      <Progress value={Math.min(percent, 100)} className="h-1 w-10" aria-label={`Uso da meta ${labels[bucket]}`} />
                      <span className="w-7 text-[10px] tabular-nums text-muted-foreground">{percent}%</span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
