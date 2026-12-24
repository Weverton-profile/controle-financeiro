import { useEffect, useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, Wallet } from 'lucide-react'
import { getFinancialSummary } from '../../services/reports'
import { formatCurrency } from '../../utils/currency'

type Summary = {
  totalBalance: number
  monthlyIncome: number
  monthlyExpenses: number
  monthlyResult: number
}

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadSummary() {
      try {
        const today = new Date()

        const data = await getFinancialSummary(
          today.getFullYear(),
          today.getMonth() + 1,
        )

        setSummary(data)
      } catch (err) {
        console.error('Erro ao carregar Dashboard:', err)
        setError('Não foi possível carregar os dados financeiros.')
      }
    }

    loadSummary()
  }, [])

  const cards = [
    {
      title: 'Saldo total',
      value: summary?.totalBalance,
      icon: Wallet,
      color: 'text-purple-600',
      background: 'bg-purple-50',
    },
    {
      title: 'Entradas do mês',
      value: summary?.monthlyIncome,
      icon: ArrowUpCircle,
      color: 'text-green-600',
      background: 'bg-green-50',
    },
    {
      title: 'Despesas do mês',
      value: summary?.monthlyExpenses,
      icon: ArrowDownCircle,
      color: 'text-red-600',
      background: 'bg-red-50',
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">
          Dashboard
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Acompanhe sua situação financeira.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ title, value, icon: Icon, color, background }) => (
          <div
            key={title}
            className="rounded-xl bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{title}</p>

              <div className={`rounded-lg p-3 ${background}`}>
                <Icon size={21} className={color} />
              </div>
            </div>

            <p className="mt-4 text-2xl font-bold text-slate-800">
              {summary
                ? formatCurrency(value ?? 0)
                : 'Carregando...'}
            </p>
          </div>
        ))}
      </div>

      {summary && (
        <div className="mt-5 rounded-xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Resultado do mês
          </p>

          <p
            className={`mt-2 text-2xl font-bold ${
              summary.monthlyResult >= 0
                ? 'text-green-600'
                : 'text-red-600'
            }`}
          >
            {formatCurrency(summary.monthlyResult)}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Diferença entre entradas e despesas do mês atual.
          </p>
        </div>
      )}
    </div>
  )
}
