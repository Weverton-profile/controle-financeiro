import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Trash2,
  ArrowDownCircle,
  Pencil,
  Search,
  X,
  Filter,
} from 'lucide-react'
import {
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactions,
} from '../../services/transactions'
import { getAccounts } from '../../services/accounts'
import {
  getCategories,
  getTransactionTypes,
} from '../../services/categories'
import { formatCurrency } from '../../utils/currency'
import type {
  Account,
  Category,
  Transaction,
  TransactionType,
} from '../../types/finance'

function getToday() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

export default function Expenses() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [types, setTypes] = useState<TransactionType[]>([])

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getToday())
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [typeId, setTypeId] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Filtros
  const [search, setSearch] = useState('')
  const [filterAccount, setFilterAccount] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterType, setFilterType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortOrder, setSortOrder] = useState('date-desc')

  async function loadData() {
    const [transactionData, accountData, categoryData, typeData] =
      await Promise.all([
        getTransactions(),
        getAccounts(),
        getCategories(),
        getTransactionTypes(),
      ])

    setTransactions(
      transactionData.filter(
        (transaction) => transaction.direction === 'expense',
      ),
    )

    setAccounts(accountData)
    setCategories(categoryData)
    setTypes(typeData)
  }

  useEffect(() => {
    loadData()
  }, [])

  function resetForm() {
    setDescription('')
    setAmount('')
    setDate(getToday())
    setAccountId('')
    setCategoryId('')
    setTypeId('')
    setEditingId(null)
    setError('')
    setShowForm(false)
  }

  function handleNewExpense() {
    resetForm()
    setShowForm(true)
  }

  function handleEdit(transaction: Transaction) {
    setEditingId(transaction.id)
    setDescription(transaction.description)
    setAmount((transaction.amount / 100).toFixed(2))
    setDate(transaction.date)
    setAccountId(transaction.accountId)
    setCategoryId(transaction.categoryId ?? '')
    setTypeId(transaction.typeId)
    setError('')
    setShowForm(true)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const parsedAmount = Number(amount.replace(',', '.'))

    if (!description.trim()) {
      setError('Informe a descrição da despesa.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido.')
      return
    }

    if (!date) {
      setError('Informe a data da despesa.')
      return
    }

    if (!accountId || !categoryId || !typeId) {
      setError('Selecione a conta, categoria e tipo.')
      return
    }

    try {
      const transactionData = {
        description,
        date,
        direction: 'expense' as const,
        amount: Math.round(parsedAmount * 100),
        accountId,
        categoryId,
        typeId,
      }

      if (editingId) {
        await updateTransaction(editingId, transactionData)
      } else {
        await createTransaction(transactionData)
      }

      resetForm()
      await loadData()
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a despesa.',
      )
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Deseja excluir esta despesa?')) return

    try {
      await deleteTransaction(id)
      await loadData()

      if (editingId === id) {
        resetForm()
      }
    } catch (err) {
      console.error(err)
      setError('Não foi possível excluir a despesa.')
    }
  }

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR')

    const result = transactions.filter((transaction) => {
      if (
        normalizedSearch &&
        !transaction.description
          .toLocaleLowerCase('pt-BR')
          .includes(normalizedSearch)
      ) {
        return false
      }

      if (filterAccount && transaction.accountId !== filterAccount) {
        return false
      }

      if (filterCategory && transaction.categoryId !== filterCategory) {
        return false
      }

      if (filterType && transaction.typeId !== filterType) {
        return false
      }

      if (startDate && transaction.date < startDate) {
        return false
      }

      if (endDate && transaction.date > endDate) {
        return false
      }

      return true
    })

    return result.sort((a, b) => {
      switch (sortOrder) {
        case 'date-asc':
          return a.date.localeCompare(b.date)
        case 'amount-desc':
          return b.amount - a.amount
        case 'amount-asc':
          return a.amount - b.amount
        default:
          return b.date.localeCompare(a.date)
      }
    })
  }, [
    transactions,
    search,
    filterAccount,
    filterCategory,
    filterType,
    startDate,
    endDate,
    sortOrder,
  ])

  const totalExpenses = filteredTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0,
  )

  function clearFilters() {
    setSearch('')
    setFilterAccount('')
    setFilterCategory('')
    setFilterType('')
    setStartDate('')
    setEndDate('')
    setSortOrder('date-desc')
  }

  const hasFilters =
    search ||
    filterAccount ||
    filterCategory ||
    filterType ||
    startDate ||
    endDate

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Despesas</h2>
          <p className="mt-1 text-sm text-slate-500">
            Controle suas despesas financeiras.
          </p>
        </div>

        <button
          onClick={handleNewExpense}
          className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-purple-700"
        >
          <Plus size={18} />
          Nova despesa
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-xl bg-white p-6 shadow-sm"
        >
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">
              {editingId ? 'Editar despesa' : 'Cadastrar despesa'}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              title="Fechar formulário"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-600">
                Descrição
              </label>
              <input
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex.: Conta de energia"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Valor (R$)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Data
              </label>
              <input
                required
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Conta
              </label>
              <select
                required
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione uma conta</option>
                {accounts.map((account) => (
                  <option
                    key={account.id}
                    value={account.id}
                    disabled={!account.isActive}
                  >
                    {account.name}{!account.isActive ? ' (inativa)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Categoria
              </label>
              <select
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione uma categoria</option>
                {categories
                  .filter((category) => category.direction === 'expense')
                  .map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                      disabled={!category.isActive}
                    >
                      {category.name}{!category.isActive ? ' (inativa)' : ''}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Tipo
              </label>
              <select
                required
                value={typeId}
                onChange={(event) => setTypeId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione um tipo</option>
                {types
                  .filter((type) => type.direction === 'expense')
                  .map((type) => (
                    <option
                      key={type.id}
                      value={type.id}
                      disabled={!type.isActive}
                    >
                      {type.name}{!type.isActive ? ' (inativo)' : ''}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-medium text-white hover:bg-purple-700"
            >
              {editingId ? 'Salvar alterações' : 'Salvar despesa'}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Resumo */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Despesas encontradas</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {filteredTransactions.length}
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total das despesas</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {formatCurrency(totalExpenses)}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Filter size={18} />
            Filtros
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-purple-600 hover:text-purple-800"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Pesquisar descrição
            </label>
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar despesa..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Conta
            </label>
            <select
              value={filterAccount}
              onChange={(event) => setFilterAccount(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="">Todas as contas</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Categoria
            </label>
            <select
              value={filterCategory}
              onChange={(event) => setFilterCategory(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="">Todas as categorias</option>
              {categories
                .filter((category) => category.direction === 'expense')
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Tipo
            </label>
            <select
              value={filterType}
              onChange={(event) => setFilterType(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="">Todos os tipos</option>
              {types
                .filter((type) => type.direction === 'expense')
                .map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Data inicial
            </label>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Data final
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Ordenar por
            </label>
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              <option value="date-desc">Mais recentes</option>
              <option value="date-asc">Mais antigas</option>
              <option value="amount-desc">Maior valor</option>
              <option value="amount-asc">Menor valor</option>
            </select>
          </div>
        </div>
      </div>

      {/* Listagem */}
      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        {filteredTransactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredTransactions.map((transaction) => {
              const account = accounts.find(
                (item) => item.id === transaction.accountId,
              )

              const category = categories.find(
                (item) => item.id === transaction.categoryId,
              )

              const type = types.find(
                (item) => item.id === transaction.typeId,
              )

              return (
                <div
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-red-50 p-3">
                      <ArrowDownCircle
                        size={21}
                        className="text-red-600"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-800">
                        {transaction.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDate(transaction.date)} ·{' '}
                        {category?.name ?? 'Categoria removida'} ·{' '}
                        {account?.name ?? 'Conta removida'} ·{' '}
                        {type?.name ?? 'Tipo removido'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-4">
                    <span className="whitespace-nowrap font-semibold text-red-600">
                      - {formatCurrency(transaction.amount)}
                    </span>

                    <button
                      onClick={() => handleEdit(transaction)}
                      title="Editar despesa"
                      className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-600"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      onClick={() => handleDelete(transaction.id)}
                      title="Excluir despesa"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="p-10 text-center">
            <ArrowDownCircle
              size={35}
              className="mx-auto text-slate-300"
            />
            <p className="mt-3 font-medium text-slate-700">
              {transactions.length > 0
                ? 'Nenhuma despesa encontrada'
                : 'Nenhuma despesa cadastrada'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {transactions.length > 0
                ? 'Tente alterar ou limpar os filtros.'
                : 'Clique em Nova despesa para começar.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
