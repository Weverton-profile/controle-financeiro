import { useEffect, useState } from 'react'
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  CalendarDays,
  FilterX,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

import {
  getFinancialSummary,
  getMonthlyEvolution,
  getExpensesByCategory,
  getReportOptions,
} from '../../services/reports'

import type {
  MonthlyEvolution,
  CategoryExpense,
  ReportOptions,
  ReportFilters,
} from '../../services/reports'

import { formatCurrency } from '../../utils/currency'

const CHART_COLORS = [
  '#7c3aed', // Roxo
  '#0d9488', // Verde petróleo
  '#f59e0b', // Amarelo
  '#2563eb', // Azul
  '#db2777', // Rosa
  '#64748b', // Cinza azulado
  '#16a34a', // Verde
  '#ea580c', // Laranja
  '#0891b2', // Ciano
  '#84cc16', // Lima
  '#e11d48', // Vermelho rosado
  '#6366f1', // Índigo
]

const EMPTY_SUMMARY = {
  totalBalance: 0,
  monthlyIncome: 0,
  monthlyExpenses: 0,
  monthlyResult: 0,
}

export default function Reports() {
  const currentDate = new Date()

  const [year, setYear] = useState(currentDate.getFullYear())
  const [month, setMonth] = useState(currentDate.getMonth() + 1)

  // Filtros independentes de entradas
  const [incomeAccountId, setIncomeAccountId] = useState('')
  const [incomeCategoryId, setIncomeCategoryId] = useState('')
  const [incomeTypeId, setIncomeTypeId] = useState('')

  // Filtros independentes de despesas
  const [expenseAccountId, setExpenseAccountId] = useState('')
  const [expenseCategoryId, setExpenseCategoryId] = useState('')
  const [expenseTypeId, setExpenseTypeId] = useState('')

  const [options, setOptions] = useState<ReportOptions>({
    accounts: [],
    categories: [],
    types: [],
  })

  const [summary, setSummary] = useState(EMPTY_SUMMARY)

  const [monthlyEvolution, setMonthlyEvolution] = useState<
    MonthlyEvolution[]
  >([])

  const [categoryExpenses, setCategoryExpenses] = useState<
    CategoryExpense[]
  >([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const incomeFilters: ReportFilters = {
    ...(incomeAccountId ? { accountId: incomeAccountId } : {}),
    ...(incomeCategoryId ? { categoryId: incomeCategoryId } : {}),
    ...(incomeTypeId ? { typeId: incomeTypeId } : {}),
  }

  const expenseFilters: ReportFilters = {
    ...(expenseAccountId ? { accountId: expenseAccountId } : {}),
    ...(expenseCategoryId ? { categoryId: expenseCategoryId } : {}),
    ...(expenseTypeId ? { typeId: expenseTypeId } : {}),
  }

  useEffect(() => {
    async function loadOptions() {
      try {
        const data = await getReportOptions()
        setOptions(data)
      } catch (err) {
        console.error('Erro ao carregar filtros:', err)
        setError('Não foi possível carregar as opções dos filtros.')
      }
    }

    loadOptions()
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadReport() {
      setLoading(true)
      setError('')

      try {
        const [
          summaryData,
          evolutionData,
          categoryData,
        ] = await Promise.all([
          getFinancialSummary(
            year,
            month,
            incomeFilters,
            expenseFilters,
          ),
          getMonthlyEvolution(
            year,
            incomeFilters,
            expenseFilters,
          ),
          getExpensesByCategory(
            year,
            month,
            expenseFilters,
          ),
        ])

        if (cancelled) return

        setSummary(summaryData)
        setMonthlyEvolution(evolutionData)
        setCategoryExpenses(categoryData)
      } catch (err) {
        console.error('Erro ao carregar relatório:', err)

        if (!cancelled) {
          setError('Não foi possível carregar os relatórios.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadReport()

    return () => {
      cancelled = true
    }
  }, [
    year,
    month,
    incomeAccountId,
    incomeCategoryId,
    incomeTypeId,
    expenseAccountId,
    expenseCategoryId,
    expenseTypeId,
  ])

  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril',
    'Maio', 'Junho', 'Julho', 'Agosto',
    'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ]

  const cards = [
    {
      title: 'Total de entradas',
      value: summary.monthlyIncome,
      icon: TrendingUp,
      color: 'text-emerald-600',
      background: 'bg-emerald-50',
    },
    {
      title: 'Total de despesas',
      value: summary.monthlyExpenses,
      icon: TrendingDown,
      color: 'text-red-600',
      background: 'bg-red-50',
    },
    {
      title: 'Resultado do período',
      value: summary.monthlyResult,
      icon: Wallet,
      color: summary.monthlyResult >= 0
        ? 'text-emerald-600'
        : 'text-red-600',
      background: 'bg-purple-50',
    },
  ]

  function clearFilters() {
    setIncomeAccountId('')
    setIncomeCategoryId('')
    setIncomeTypeId('')

    setExpenseAccountId('')
    setExpenseCategoryId('')
    setExpenseTypeId('')

    setYear(currentDate.getFullYear())
    setMonth(currentDate.getMonth() + 1)
  }

  const hasFilters = Boolean(
    incomeAccountId ||
    incomeCategoryId ||
    incomeTypeId ||
    expenseAccountId ||
    expenseCategoryId ||
    expenseTypeId,
  )

  const totalPieExpenses = categoryExpenses.reduce(
    (total, item) => total + item.value,
    0,
  )

  const pieData = (
    categoryExpenses.length > 12
      ? [
          ...categoryExpenses.slice(0, 11),
          {
            categoryId: null,
            category: 'Outras',
            value: categoryExpenses
              .slice(11)
              .reduce((total, item) => total + item.value, 0),
          },
        ]
      : categoryExpenses
  ).map((item, index) => ({
    ...item,
    key: item.category === 'Outras'
      ? 'others'
      : item.categoryId ?? 'uncategorized',
    percentage:
      totalPieExpenses > 0
        ? (item.value / totalPieExpenses) * 100
        : 0,
    color: CHART_COLORS[index],
  }))
  
  function renderFilterSelect(
    label: string,
    value: string,
    onChange: (value: string) => void,
    items: { id: string; name: string; isActive: boolean }[],
    placeholder: string,
  ) {
    return (
      <div>
        <label className="mb-2 block text-sm text-slate-600">
          {label}
        </label>

        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-purple-500"
        >
          <option value="">{placeholder}</option>

          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
              {!item.isActive ? ' (inativo)' : ''}
            </option>
          ))}
        </select>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">
          Relatórios
        </h2>
      </div>

      {/* Período */}
      <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-slate-700">
          <CalendarDays size={20} />
          <h3 className="font-semibold">Período do relatório</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Mês
            </label>

            <select
              value={month}
              onChange={(event) => setMonth(Number(event.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-purple-500"
            >
              <option value={0}>Todos os meses</option>

              {months.map((name, index) => (
                <option key={index} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Ano
            </label>

            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-purple-500"
            >
              {Array.from(
                { length: 6 },
                (_, index) => currentDate.getFullYear() - index,
              ).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Filtros independentes */}
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-emerald-600" />
            <h3 className="font-semibold text-slate-800">
              Filtros de entradas
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {renderFilterSelect(
              'Conta',
              incomeAccountId,
              setIncomeAccountId,
              options.accounts,
              'Todas as contas',
            )}

            {renderFilterSelect(
              'Categoria',
              incomeCategoryId,
              setIncomeCategoryId,
              options.categories.filter(
                (item) => item.direction === 'income',
              ),
              'Todas as categorias',
            )}

            {renderFilterSelect(
              'Tipo',
              incomeTypeId,
              setIncomeTypeId,
              options.types.filter(
                (item) => item.direction === 'income',
              ),
              'Todos os tipos',
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <TrendingDown size={20} className="text-red-600" />
            <h3 className="font-semibold text-slate-800">
              Filtros de despesas
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {renderFilterSelect(
              'Conta',
              expenseAccountId,
              setExpenseAccountId,
              options.accounts,
              'Todas as contas',
            )}

            {renderFilterSelect(
              'Categoria',
              expenseCategoryId,
              setExpenseCategoryId,
              options.categories.filter(
                (item) => item.direction === 'expense',
              ),
              'Todas as categorias',
            )}

            {renderFilterSelect(
              'Tipo',
              expenseTypeId,
              setExpenseTypeId,
              options.types.filter(
                (item) => item.direction === 'expense',
              ),
              'Todos os tipos',
            )}
          </div>
        </div>
      </div>

      <div className="mb-6 flex justify-end">
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FilterX size={16} />
          Limpar filtros
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-slate-500">
          Carregando relatório...
        </p>
      ) : (
        <>
          {/* Indicadores */}
          <div className="grid gap-4 md:grid-cols-3">
            {cards.map((card) => {
              const Icon = card.icon

              return (
                <div
                  key={card.title}
                  className="rounded-xl bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">
                      {card.title}
                    </p>

                    <div className={`rounded-lg p-3 ${card.background}`}>
                      <Icon size={22} className={card.color} />
                    </div>
                  </div>

                  <p className={`mt-4 text-2xl font-bold ${card.color}`}>
                    {formatCurrency(card.value)}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Saldo total */}
          <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800">
              Saldo total
            </h3>

            <p className="mt-3 text-3xl font-bold text-purple-700">
              {formatCurrency(summary.totalBalance)}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Saldo geral de todas as contas e movimentações.
            </p>
          </div>

          {/* Gráficos lado a lado */}
          <div className="mt-6 grid gap-6 xl:grid-cols-2">

            {/* Evolução financeira */}
            <div className="min-w-0 rounded-xl bg-white p-5 shadow-sm">
              <div className="mb-6">
                <h3 className="font-semibold text-slate-800">
                  Evolução financeira
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Entradas e despesas de janeiro a dezembro de {year}.
                </p>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyEvolution}
                    margin={{
                      top: 10,
                      right: 5,
                      left: 0,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tickFormatter={(value) =>
                        formatCurrency(Number(value))
                      }
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={75}
                    />

                    <Tooltip
                      formatter={(value) =>
                        formatCurrency(Number(value))
                      }
                      labelStyle={{ fontWeight: 600 }}
                    />

                    <Legend />

                    <Bar
                      dataKey="income"
                      name="Entradas"
                      fill="#16a34a"
                      radius={[4, 4, 0, 0]}
                    />

                    <Bar
                      dataKey="expenses"
                      name="Despesas"
                      fill="#dc2626"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Despesas por categoria */}
            <div className="min-w-0 rounded-xl bg-white p-5 shadow-sm">
              <div className="mb-6">
                <h3 className="font-semibold text-slate-800">
                  Despesas por categoria
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {month === 0
                    ? `Distribuição dos gastos ao longo de ${year}.`
                    : `Distribuição dos gastos em ${months[month - 1]} de ${year}.`}
                </p>
              </div>

              {categoryExpenses.length === 0 ? (
                <div className="flex h-80 flex-col items-center justify-center text-center">
                  <Wallet
                    size={36}
                    className="text-slate-300"
                  />

                  <p className="mt-3 font-medium text-slate-600">
                    Nenhuma despesa encontrada
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    Não existem despesas para os filtros selecionados.
                  </p>
                </div>
              ) : (
                <>
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={100}
                          paddingAngle={3}
                        >
                          {pieData.map((item) => (
                            <Cell
                              key={item.key}
                              fill={item.color}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          formatter={(value, name, item) => {
                            const percentage = Number(item.payload.percentage)

                            return [
                              `${formatCurrency(Number(value))} (${percentage.toFixed(1).replace('.', ',')}%)`,
                              name,
                            ]
                          }}
                        />

                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-2 space-y-3">
                    {pieData.map((item) => {
                      const percentage = item.percentage

                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{
                                backgroundColor: item.color,
                              }}
                            />

                            <span className="truncate text-sm text-slate-600">
                              {item.category}
                            </span>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-slate-800">
                              {formatCurrency(item.value)}
                            </p>

                            <p className="text-xs text-slate-400">
                              {percentage.toFixed(1).replace('.', ',')}%
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
