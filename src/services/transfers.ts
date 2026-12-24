import { db } from '../database/db'
import type { Transfer } from '../types/finance'

type CreateTransferData = {
  description?: string
  date: string
  amount: number
  fromAccountId: string
  toAccountId: string
}

export async function getTransfers(): Promise<Transfer[]> {
  return db.transfers.orderBy('date').reverse().toArray()
}

export async function createTransfer(
  data: CreateTransferData,
): Promise<Transfer> {
  if (!Number.isSafeInteger(data.amount) || data.amount <= 0) {
    throw new Error('O valor da transferência deve ser maior que zero.')
  }

  if (data.fromAccountId === data.toAccountId) {
    throw new Error('A conta de origem e destino devem ser diferentes.')
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    throw new Error('Informe uma data válida.')
  }

  const parsedDate = new Date(`${data.date}T00:00:00`)

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== data.date
  ) {
    throw new Error('Informe uma data válida.')
  }

  return db.transaction('rw', db.accounts, db.transfers, async () => {
    const [fromAccount, toAccount] = await Promise.all([
      db.accounts.get(data.fromAccountId),
      db.accounts.get(data.toAccountId),
    ])

    if (!fromAccount || !toAccount) {
      throw new Error('Uma das contas selecionadas não existe.')
    }

    if (!fromAccount.isActive || !toAccount.isActive) {
      throw new Error('As transferências só podem envolver contas ativas.')
    }

    const now = new Date().toISOString()

    const transfer: Transfer = {
      id: crypto.randomUUID(),
      description: data.description?.trim() || 'Transferência entre contas',
      date: data.date,
      amount: data.amount,
      fromAccountId: data.fromAccountId,
      toAccountId: data.toAccountId,
      createdAt: now,
      updatedAt: now,
    }

    await db.transfers.add(transfer)

    return transfer
  })
}

export async function deleteTransfer(id: string): Promise<void> {
  await db.transfers.delete(id)
}
