import { useEffect, useState } from 'react'
import {
  Plus,
  Wallet,
  Power,
  Pencil,
  ArrowLeftRight,
  Trash2,
} from 'lucide-react'

import {
  createAccount,
  updateAccount,
  deactivateAccount,
  getAccounts,
} from '../../services/accounts'

import {
  createTransfer,
  getTransfers,
  deleteTransfer,
} from '../../services/transfers'

import { getAccountBalance } from '../../services/reports'
import { formatCurrency } from '../../utils/currency'

import type { Account, Transfer } from '../../types/finance'

function getTodayDate(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR')
}

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [balances, setBalances] = useState<Record<string, number>>({})
  const [transfers, setTransfers] = useState<Transfer[]>([])

  const [name, setName] = useState('')
  const [initialBalance, setInitialBalance] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [showTransferForm, setShowTransferForm] = useState(false)

  const [error, setError] = useState('')
  const [transferError, setTransferError] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)

  const [fromAccountId, setFromAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferDate, setTransferDate] = useState(getTodayDate())
  const [transferDescription, setTransferDescription] = useState('')

  async function loadAccounts() {
    const [data, transferData] = await Promise.all([
      getAccounts(),
      getTransfers(),
    ])

    setAccounts(data)
    setTransfers(transferData)

    const balanceEntries = await Promise.all(
      data.map(async (account) => {
        const balance = await getAccountBalance(account.id)
        return [account.id, balance] as const
      }),
    )

    setBalances(Object.fromEntries(balanceEntries))
  }

  useEffect(() => {
    loadAccounts().catch(console.error)
  }, [])

  function resetForm() {
    setName('')
    setInitialBalance('')
    setEditingId(null)
    setShowForm(false)
    setError('')
  }

  function resetTransferForm() {
    setFromAccountId('')
    setToAccountId('')
    setTransferAmount('')
    setTransferDate(getTodayDate())
    setTransferDescription('')
    setShowTransferForm(false)
    setTransferError('')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const parsedBalance = Number(initialBalance.replace(',', '.'))

    if (!name.trim()) {
      setError('Informe o nome da conta.')
      return
    }

    if (!Number.isFinite(parsedBalance)) {
      setError('Informe um saldo inicial válido.')
      return
    }

    try {
      const accountData = {
        name,
        initialBalance: Math.round(parsedBalance * 100),
      }

      if (editingId) {
        await updateAccount(editingId, accountData)
      } else {
        await createAccount(accountData)
      }

      resetForm()
      await loadAccounts()
    } catch (err) {
      console.error(err)
      setError('Não foi possível salvar a conta.')
    }
  }

  function handleEdit(account: Account) {
    resetTransferForm()
    setEditingId(account.id)
    setName(account.name)
    setInitialBalance((account.initialBalance / 100).toFixed(2))
    setShowForm(true)
    setError('')
  }

  async function handleDeactivate(id: string) {
    const confirmed = window.confirm(
      'Deseja realmente desativar esta conta?',
    )

    if (!confirmed) return

    try {
      await deactivateAccount(id)
      await loadAccounts()
    } catch (err) {
      console.error(err)
      setError('Não foi possível desativar a conta.')
    }
  }

  async function handleTransferSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setTransferError('')

    const parsedAmount = Number(transferAmount.replace(',', '.'))

    if (!fromAccountId || !toAccountId) {
      setTransferError('Selecione as contas de origem e destino.')
      return
    }

    if (fromAccountId === toAccountId) {
      setTransferError('A conta de origem e destino devem ser diferentes.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setTransferError('Informe um valor válido para a transferência.')
      return
    }

    try {
      await createTransfer({
        fromAccountId,
        toAccountId,
        amount: Math.round(parsedAmount * 100),
        date: transferDate,
        description: transferDescription,
      })

      resetTransferForm()
      await loadAccounts()
    } catch (err) {
      console.error(err)
      setTransferError(
        err instanceof Error
          ? err.message
          : 'Não foi possível realizar a transferência.',
      )
    }
  }

  async function handleDeleteTransfer(id: string) {
    const confirmed = window.confirm(
      'Deseja realmente excluir esta transferência? Os saldos das contas serão recalculados.',
    )

    if (!confirmed) return

    try {
      await deleteTransfer(id)
      await loadAccounts()
    } catch (err) {
      console.error(err)
      setTransferError('Não foi possível excluir a transferência.')
    }
  }

  const activeAccounts = accounts.filter((account) => account.isActive)

  const accountNames = new Map(
    accounts.map((account) => [account.id, account.name]),
  )

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Contas
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Gerencie suas contas bancárias e carteiras.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              resetForm()
              setShowTransferForm((current) => !current)
              setTransferError('')
            }}
            disabled={activeAccounts.length < 2}
            className="flex items-center gap-2 rounded-lg border border-purple-200 px-4 py-2.5 text-sm font-medium text-purple-700 hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
            title={
              activeAccounts.length < 2
                ? 'Cadastre pelo menos duas contas ativas.'
                : 'Realizar transferência'
            }
          >
            <ArrowLeftRight size={18} />
            Transferir
          </button>

          <button
            onClick={() => {
              resetTransferForm()

              if (showForm) {
                resetForm()
              } else {
                setShowForm(true)
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-purple-700"
          >
            <Plus size={18} />
            Nova conta
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-xl bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 font-semibold text-slate-800">
            {editingId ? 'Editar conta' : 'Cadastrar conta'}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Nome da conta
              </label>

              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Nubank, Carteira..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Saldo inicial (R$)
              </label>

              <input
                type="number"
                step="0.01"
                value={initialBalance}
                onChange={(event) => setInitialBalance(event.target.value)}
                placeholder="0,00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-medium text-white hover:bg-purple-700"
            >
              {editingId ? 'Salvar alterações' : 'Salvar conta'}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {showTransferForm && (
        <form
          onSubmit={handleTransferSubmit}
          className="mb-6 rounded-xl bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 font-semibold text-slate-800">
            Nova transferência
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Conta de origem
              </label>

              <select
                value={fromAccountId}
                onChange={(event) => setFromAccountId(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              >
                <option value="">Selecione a conta</option>

                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Conta de destino
              </label>

              <select
                value={toAccountId}
                onChange={(event) => setToAccountId(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              >
                <option value="">Selecione a conta</option>

                {activeAccounts
                  .filter((account) => account.id !== fromAccountId)
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Valor (R$)
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={transferAmount}
                onChange={(event) => setTransferAmount(event.target.value)}
                placeholder="0,00"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-600">
                Data
              </label>

              <input
                type="date"
                value={transferDate}
                onChange={(event) => setTransferDate(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-600">
                Descrição (opcional)
              </label>

              <input
                value={transferDescription}
                onChange={(event) =>
                  setTransferDescription(event.target.value)
                }
                placeholder="Ex.: Transferência para reserva"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {transferError && (
            <p className="mt-3 text-sm text-red-600">
              {transferError}
            </p>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-medium text-white hover:bg-purple-700"
            >
              Confirmar transferência
            </button>

            <button
              type="button"
              onClick={resetTransferForm}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="rounded-xl bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-lg bg-purple-50 p-3">
                <Wallet size={22} className="text-purple-600" />
              </div>

              <div className="flex items-center gap-1">
                {account.isActive && (
                  <>
                    <button
                      onClick={() => handleEdit(account)}
                      title="Editar conta"
                      className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-600"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      onClick={() => handleDeactivate(account.id)}
                      title="Desativar conta"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Power size={18} />
                    </button>
                  </>
                )}

                {!account.isActive && (
                  <span className="text-xs text-slate-400">
                    Inativa
                  </span>
                )}
              </div>
            </div>

            <h3 className="mt-4 font-semibold text-slate-800">
              {account.name}
            </h3>

            <p className="mt-2 text-xl font-bold text-slate-800">
              {balances[account.id] !== undefined
                ? formatCurrency(balances[account.id])
                : 'Calculando...'}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Saldo atual
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Saldo inicial: {formatCurrency(account.initialBalance)}
            </p>
          </div>
        ))}
      </div>

      {accounts.length === 0 && (
        <div className="rounded-xl bg-white p-10 text-center shadow-sm">
          <Wallet size={35} className="mx-auto text-slate-300" />

          <p className="mt-3 font-medium text-slate-700">
            Nenhuma conta cadastrada
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Clique em Nova conta para começar.
          </p>
        </div>
      )}

      <div className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <ArrowLeftRight size={20} className="text-purple-600" />
          <h3 className="text-lg font-semibold text-slate-800">
            Histórico de transferências
          </h3>
        </div>

        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          {transfers.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {transfers.map((transfer) => (
                <div
                  key={transfer.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">
                      {transfer.description}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {accountNames.get(transfer.fromAccountId) ?? 'Conta removida'}
                      {' → '}
                      {accountNames.get(transfer.toAccountId) ?? 'Conta removida'}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(transfer.date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-slate-700">
                      {formatCurrency(transfer.amount)}
                    </span>

                    <button
                      onClick={() => handleDeleteTransfer(transfer.id)}
                      title="Excluir transferência"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-8 text-center text-sm text-slate-500">
              Nenhuma transferência registrada.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
