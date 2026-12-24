import { db } from '../database/db'
import type { Account } from '../types/finance'

export type CreateAccountData = {
  name: string
  initialBalance: number
}

export async function getAccounts(): Promise<Account[]> {
  return db.accounts.orderBy('name').toArray()
}

export async function createAccount(
  data: CreateAccountData,
): Promise<string> {
  const now = new Date().toISOString()

  const account: Account = {
    id: crypto.randomUUID(),
    name: data.name.trim(),
    initialBalance: data.initialBalance,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  await db.accounts.add(account)

  return account.id
}

export async function updateAccount(
  id: string,
  data: CreateAccountData,
): Promise<void> {
  await db.accounts.update(id, {
    name: data.name.trim(),
    initialBalance: data.initialBalance,
    updatedAt: new Date().toISOString(),
  })
}

export async function deactivateAccount(id: string): Promise<void> {
  await db.accounts.update(id, {
    isActive: false,
    updatedAt: new Date().toISOString(),
  })
}
