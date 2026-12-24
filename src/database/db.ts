
import Dexie, { type Table } from 'dexie'
import type { DatabaseSchema } from './schema'

class FinanceDatabase extends Dexie {
  transactions!: Table<DatabaseSchema['transactions'], string>
  transfers!: Table<DatabaseSchema['transfers'], string>
  accounts!: Table<DatabaseSchema['accounts'], string>
  categories!: Table<DatabaseSchema['categories'], string>
  transactionTypes!: Table<DatabaseSchema['transactionTypes'], string>
  settings!: Table<DatabaseSchema['settings'], string>

  constructor() {
    super('ControleFinanceiroDB')

    // Versão anterior
    this.version(1).stores({
      transactions:
        'id, date, direction, accountId, categoryId, typeId',
      accounts: 'id, name, isActive',
      categories: 'id, name, direction, isActive',
      transactionTypes: 'id, name, direction, isActive',
      settings: 'key',
    })

    // Nova versão com transferências
    this.version(2).stores({
      transactions:
        'id, date, direction, accountId, categoryId, typeId',
      transfers: 'id, date, fromAccountId, toAccountId',
      accounts: 'id, name, isActive',
      categories: 'id, name, direction, isActive',
      transactionTypes: 'id, name, direction, isActive',
      settings: 'key',
    })
  }
}

export const db = new FinanceDatabase()
