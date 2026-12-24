import { db } from '../database/db'
import type { Account, Category, TransactionType } from '../types/finance'

export type ReportFilters = {
  accountId?: string
  categoryId?: string
  typeId?: string
}

export type FinancialSummary = {
  totalBalance: number
  monthlyIncome: number
  monthlyExpenses: number
  monthlyResult: number
}

export type MonthlyEvolution = {
  month: string
  income: number
  expenses: number
}

export type CategoryExpense = {
  categoryId: string | null
  category: string
  value: number
}

export type ReportOptions = {
  accounts: Account[]
  categories: Category[]
  types: TransactionType[]
}

function applyFilters<T extends {
  accountId: string
  categoryId: string | null
  typeId: string
}>(
  transactions: T[],
  filters: ReportFilters = {},
): T[] {
  return transactions.filter((transaction) => {
    if (
      filters.accountId &&
      transaction.accountId !== filters.accountId
    ) {
      return false
    }

    if (
      filters.categoryId &&
      transaction.categoryId !== filters.categoryId
    ) {
      return false
    }

    if (
      filters.typeId &&
      transaction.typeId !== filters.typeId
    ) {
      return false
    }

    return true
  })
}

function isInPeriod(
  transactionDate: string,
  year: number,
  month: number,
): boolean {
  const [transactionYear, transactionMonth] = transactionDate
    .split('-')
    .map(Number)

  return (
    transactionYear === year &&
    (month === 0 || transactionMonth === month)
  )
}

export async function getReportOptions(): Promise<ReportOptions> {
  const [accounts, categories, types] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactionTypes.toArray(),
  ])

  return {
    accounts,
    categories,
    types,
  }
}

export async function getFinancialSummary(
  year: number,
  month: number,
  incomeFilters: ReportFilters = {},
  expenseFilters: ReportFilters = {},
): Promise<FinancialSummary> {
  const [accounts, transactions] = await Promise.all([
    db.accounts.toArray(),
    db.transactions.toArray(),
  ])

  const totalInitialBalance = accounts.reduce(
    (total, account) => total + account.initialBalance,
    0,
  )

  const totalIncome = transactions
    .filter((transaction) => transaction.direction === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0)

  const totalExpenses = transactions
    .filter((transaction) => transaction.direction === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0)

  const periodTransactions = transactions.filter((transaction) =>
    isInPeriod(transaction.date, year, month),
  )

  const periodIncome = applyFilters(
    periodTransactions.filter(
      (transaction) => transaction.direction === 'income',
    ),
    incomeFilters,
  ).reduce((total, transaction) => total + transaction.amount, 0)

  const periodExpenses = applyFilters(
    periodTransactions.filter(
      (transaction) => transaction.direction === 'expense',
    ),
    expenseFilters,
  ).reduce((total, transaction) => total + transaction.amount, 0)

  return {
    totalBalance: totalInitialBalance + totalIncome - totalExpenses,
    monthlyIncome: periodIncome,
    monthlyExpenses: periodExpenses,
    monthlyResult: periodIncome - periodExpenses,
  }
}

export async function getAccountBalance(accountId: string): Promise<number> {
  const account = await db.accounts.get(accountId)

  if (!account) {
    throw new Error('Conta não encontrada.')
  }

  const [transactions, outgoingTransfers, incomingTransfers] =
    await Promise.all([
      db.transactions
        .where('accountId')
        .equals(accountId)
        .toArray(),

      db.transfers
        .where('fromAccountId')
        .equals(accountId)
        .toArray(),

      db.transfers
        .where('toAccountId')
        .equals(accountId)
        .toArray(),
    ])

  const transactionBalance = transactions.reduce(
    (balance, transaction) =>
      transaction.direction === 'income'
        ? balance + transaction.amount
        : balance - transaction.amount,
    account.initialBalance,
  )

  const outgoingTotal = outgoingTransfers.reduce(
    (total, transfer) => total + transfer.amount,
    0,
  )

  const incomingTotal = incomingTransfers.reduce(
    (total, transfer) => total + transfer.amount,
    0,
  )

  return transactionBalance - outgoingTotal + incomingTotal
}

export async function getMonthlyEvolution(
  year: number,
  incomeFilters: ReportFilters = {},
  expenseFilters: ReportFilters = {},
): Promise<MonthlyEvolution[]> {
  const transactions = await db.transactions.toArray()

  const incomeTransactions = applyFilters(
    transactions.filter(
      (transaction) => transaction.direction === 'income',
    ),
    incomeFilters,
  )

  const expenseTransactions = applyFilters(
    transactions.filter(
      (transaction) => transaction.direction === 'expense',
    ),
    expenseFilters,
  )

  const monthNames = [
    'Jan', 'Fev', 'Mar', 'Abr',
    'Mai', 'Jun', 'Jul', 'Ago',
    'Set', 'Out', 'Nov', 'Dez',
  ]

  return monthNames.map((monthName, index) => {
    const monthNumber = index + 1

    const isInMonth = (transaction: { date: string }) =>
      isInPeriod(transaction.date, year, monthNumber)

    const income = incomeTransactions
      .filter(isInMonth)
      .reduce((total, transaction) => total + transaction.amount, 0)

    const expenses = expenseTransactions
      .filter(isInMonth)
      .reduce((total, transaction) => total + transaction.amount, 0)

    return {
      month: monthName,
      income,
      expenses,
    }
  })
}

export async function getExpensesByCategory(
  year: number,
  month: number,
  filters: ReportFilters = {},
): Promise<CategoryExpense[]> {
  const [transactions, categories] = await Promise.all([
    db.transactions.toArray(),
    db.categories.toArray(),
  ])

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  )

  const periodExpenses = applyFilters(
    transactions.filter(
      (transaction) =>
        transaction.direction === 'expense' &&
        isInPeriod(transaction.date, year, month),
    ),
    filters,
  )

  const totals = new Map<string, CategoryExpense>()

  for (const transaction of periodExpenses) {
    const categoryId = transaction.categoryId
    const key = categoryId ?? 'uncategorized'

    const existing = totals.get(key)

    if (existing) {
      existing.value += transaction.amount
    } else {
      totals.set(key, {
        categoryId,
        category: categoryId
          ? categoryNames.get(categoryId) ?? 'Categoria removida'
          : 'Sem categoria',
        value: transaction.amount,
      })
    }
  }

  return Array.from(totals.values()).sort(
    (a, b) => b.value - a.value,
  )
}
