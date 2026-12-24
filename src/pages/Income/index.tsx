import { useEffect, useState } from 'react'
import { Plus, Trash2, ArrowUpCircle } from 'lucide-react'
import {
  createTransaction,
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

export default function Income() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [types, setTypes] = useState<TransactionType[]>([])

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [typeId, setTypeId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')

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
        (transaction) => transaction.direction === 'income',
      ),
    )

    setAccounts(accountData.filter((account) => account.isActive))
    setCategories(
      categoryData.filter(
        (category) => category.isActive && category.direction === 'income',
      ),
    )
    setTypes(
      typeData.filter(
        (type) => type.isActive && type.direction === 'income',
      ),
    )
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const parsedAmount = Number(amount.replace(',', '.'))

    if (!description.trim()) {
      setError('Informe a descrição da entrada.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido.')
      return
    }

    if (!accountId || !categoryId || !typeId) {
      setError('Selecione a conta, categoria e tipo.')
      return
    }

    try {
      await createTransaction({
        description,
        date,
        direction: 'income',
        amount: Math.round(parsedAmount * 100),
        accountId,
        categoryId,
        typeId,
      })

      setDescription('')
      setAmount('')
      setDate(new Date().toLocaleDateString('en-CA'))
      setAccountId('')
      setCategoryId('')
      setTypeId('')
      setShowForm(false)

      await loadData()
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível cadastrar a entrada.',
      )
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Deseja excluir esta entrada?')) return

    await deleteTransaction(id)
    await loadData()
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Entradas</h2>
          <p className="mt-1 text-sm text-slate-500">
            Controle seus recebimentos financeiros.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm)
            setError('')
          }}
          className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-purple-700"
        >
          <Plus size={18} />
          Nova entrada
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-xl bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 font-semibold text-slate-800">
            Cadastrar entrada
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-600">
                Descrição
              </label>
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex.: Salário"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Valor (R$)
              </label>
              <input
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
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Conta de destino
              </label>
              <select
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione uma conta</option>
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
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione uma categoria</option>
                {categories.map((category) => (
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
                value={typeId}
                onChange={(event) => setTypeId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                <option value="">Selecione um tipo</option>
                {types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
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
              Salvar entrada
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setError('')
              }}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        {transactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {transactions.map((transaction) => {
              const account = accounts.find(
                (item) => item.id === transaction.accountId,
              )
              const category = categories.find(
                (item) => item.id === transaction.categoryId,
              )

              return (
                <div
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-green-50 p-3">
                      <ArrowUpCircle size={21} className="text-green-600" />
                    </div>

                    <div>
                      <p className="font-medium text-slate-800">
                        {transaction.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {transaction.date} · {category?.name ?? 'Categoria'} · {account?.name ?? 'Conta'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-green-600">
                      + {formatCurrency(transaction.amount)}
                    </span>

                    <button
                      onClick={() => handleDelete(transaction.id)}
                      title="Excluir entrada"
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
            <ArrowUpCircle size={35} className="mx-auto text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">
              Nenhuma entrada cadastrada
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Clique em Nova entrada para começar.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
