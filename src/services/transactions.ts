import { db } from '../database/db'
import type { Transaction } from '../types/finance'

export type CreateTransactionData = {
  description: string
  date: string
  direction: 'income' | 'expense'
  amount: number
  accountId: string
  categoryId: string | null
  typeId: string
}

export async function getTransactions(): Promise<Transaction[]> {
  return db.transactions.orderBy('date').reverse().toArray()
}

export async function createTransaction(
  data: CreateTransactionData,
): Promise<string> {
  if (data.amount <= 0 || !Number.isSafeInteger(data.amount)) {
    throw new Error('O valor deve ser um número inteiro positivo em centavos.')
  }

  const account = await db.accounts.get(data.accountId)

  if (!account || !account.isActive) {
    throw new Error('A conta selecionada não existe ou está inativa.')
  }

  const type = await db.transactionTypes.get(data.typeId)

  if (!type || !type.isActive || type.direction !== data.direction) {
    throw new Error('O tipo selecionado é inválido para esta movimentação.')
  }

  if (data.categoryId) {
    const category = await db.categories.get(data.categoryId)

    if (
      !category ||
      !category.isActive ||
      category.direction !== data.direction
    ) {
      throw new Error('A categoria selecionada é inválida.')
    }
  }

  const now = new Date().toISOString()

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    description: data.description.trim(),
    date: data.date,
    direction: data.direction,
    amount: data.amount,
    accountId: data.accountId,
    categoryId: data.categoryId,
    typeId: data.typeId,
    createdAt: now,
    updatedAt: now,
  }

  await db.transactions.add(transaction)

  return transaction.id
}

export async function updateTransaction(
  id: string,
  data: CreateTransactionData,
): Promise<void> {
  const existing = await db.transactions.get(id)

  if (!existing) {
    throw new Error('Movimentação não encontrada.')
  }

  await createTransactionValidation(data)

  await db.transactions.update(id, {
    ...data,
    description: data.description.trim(),
    updatedAt: new Date().toISOString(),
  })
}

async function createTransactionValidation(
  data: CreateTransactionData,
): Promise<void> {
  if (data.amount <= 0 || !Number.isSafeInteger(data.amount)) {
    throw new Error('O valor deve ser um número inteiro positivo em centavos.')
  }

  const account = await db.accounts.get(data.accountId)

  if (!account || !account.isActive) {
    throw new Error('A conta selecionada não existe ou está inativa.')
  }

  const type = await db.transactionTypes.get(data.typeId)

  if (!type || !type.isActive || type.direction !== data.direction) {
    throw new Error('O tipo selecionado é inválido para esta movimentação.')
  }

  if (data.categoryId) {
    const category = await db.categories.get(data.categoryId)

    if (
      !category ||
      !category.isActive ||
      category.direction !== data.direction
    ) {
      throw new Error('A categoria selecionada é inválida.')
    }
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transactions.delete(id)
}
