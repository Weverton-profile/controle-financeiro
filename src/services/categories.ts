import { db } from '../database/db'
import type {
  Category,
  TransactionType,
  TransactionDirection,
} from '../types/finance'

export type CreateClassificationData = {
  name: string
  direction: TransactionDirection
}

export async function getCategories(): Promise<Category[]> {
  return db.categories.orderBy('name').toArray()
}

export async function createCategory(
  data: CreateClassificationData,
): Promise<string> {
  const now = new Date().toISOString()

  const category: Category = {
    id: crypto.randomUUID(),
    name: data.name.trim(),
    direction: data.direction,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  await db.categories.add(category)

  return category.id
}

export async function deactivateCategory(id: string): Promise<void> {
  await db.categories.update(id, {
    isActive: false,
    updatedAt: new Date().toISOString(),
  })
}

export async function getTransactionTypes(): Promise<TransactionType[]> {
  return db.transactionTypes.orderBy('name').toArray()
}

export async function createTransactionType(
  data: CreateClassificationData,
): Promise<string> {
  const now = new Date().toISOString()

  const type: TransactionType = {
    id: crypto.randomUUID(),
    name: data.name.trim(),
    direction: data.direction,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  await db.transactionTypes.add(type)

  return type.id
}

export async function deactivateTransactionType(
  id: string,
): Promise<void> {
  await db.transactionTypes.update(id, {
    isActive: false,
    updatedAt: new Date().toISOString(),
  })
}
