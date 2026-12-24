import type {
  Transaction,
  Account,
  Category,
  TransactionType,
  AppSetting,
  Transfer,
} from '../types/finance'

export type DatabaseSchema = {
  transactions: Transaction
  transfers: Transfer
  accounts: Account
  categories: Category
  transactionTypes: TransactionType
  settings: AppSetting
}