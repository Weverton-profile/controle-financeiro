export type TransactionDirection = 'income' | 'expense'

export interface Transaction {
  id: string
  description: string
  date: string
  direction: TransactionDirection
  amount: number
  accountId: string
  categoryId: string | null
  typeId: string
  createdAt: string
  updatedAt: string
}

export interface Account {
  id: string
  name: string
  initialBalance: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  direction: TransactionDirection
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface TransactionType {
  id: string
  name: string
  direction: TransactionDirection
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AppSetting {
  key: string
  value: unknown
}

export interface Transfer {
  id: string
  description: string
  date: string
  amount: number
  fromAccountId: string
  toAccountId: string
  createdAt: string
  updatedAt: string
}
