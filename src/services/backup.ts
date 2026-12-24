import * as XLSX from 'xlsx'
import { db } from '../database/db'
import type {
  Transaction,
  Account,
  Category,
  TransactionType,
  AppSetting,
  Transfer,
} from '../types/finance'

const BACKUP_VERSION = 2
const LEGACY_BACKUP_VERSION = 1

const SHEETS = {
  metadata: 'Informações',
  transactions: 'Transações',
  transfers: 'Transferências',
  accounts: 'Contas',
  categories: 'Categorias',
  transactionTypes: 'Tipos',
  settings: 'Configurações',
}

export interface BackupData {
  transactions: Transaction[]
  transfers: Transfer[]
  accounts: Account[]
  categories: Category[]
  transactionTypes: TransactionType[]
  settings: AppSetting[]
}

function formatBrazilianDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)

  if (!match) {
    throw new Error(`Data inválida: ${date}`)
  }

  return `${match[3]}/${match[2]}/${match[1]}`
}

function parseBrazilianDate(date: unknown): string {
  if (typeof date !== 'string') {
    throw new Error('A data da transação contém um valor inválido.')
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date)

  if (!match) {
    throw new Error(`Data inválida na planilha: ${date}`)
  }

  const [, day, month, year] = match
  const parsed = new Date(Number(year), Number(month) - 1, Number(day))

  if (
    parsed.getFullYear() !== Number(year) ||
    parsed.getMonth() !== Number(month) - 1 ||
    parsed.getDate() !== Number(day)
  ) {
    throw new Error(`Data inválida na planilha: ${date}`)
  }

  return `${year}-${month}-${day}`
}

function createWorkbook(data: BackupData): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new()

  const metadata = [
    ['campo', 'valor'],
    ['versao', BACKUP_VERSION],
    ['exportadoEm', new Date().toISOString()],
    ['aplicativo', 'Controle Financeiro'],
  ]

  const sheets = [
    {
      name: SHEETS.metadata,
      data: metadata,
    },
    {
      name: SHEETS.transactions,
      data: [
        [
          'ID',
          'Descrição',
          'Data',
          'Movimentação',
          'Valor (centavos)',
          'ID da conta',
          'ID da categoria',
          'ID do tipo',
          'Criado em',
          'Atualizado em',
        ],
        ...data.transactions.map((item) => [
          item.id,
          item.description,
          formatBrazilianDate(item.date),
          item.direction,
          item.amount,
          item.accountId,
          item.categoryId,
          item.typeId,
          item.createdAt,
          item.updatedAt,
        ]),
      ],
    },
    {
      name: SHEETS.transfers,
      data: [
        [
          'ID',
          'Descrição',
          'Data',
          'Valor (centavos)',
          'ID da conta de origem',
          'ID da conta de destino',
          'Criado em',
          'Atualizado em',
        ],
        ...data.transfers.map((item) => [
          item.id,
          item.description,
          formatBrazilianDate(item.date),
          item.amount,
          item.fromAccountId,
          item.toAccountId,
          item.createdAt,
          item.updatedAt,
        ]),
      ],
    },
    {
      name: SHEETS.accounts,
      data: [
        [
          'ID',
          'Nome',
          'Saldo inicial (centavos)',
          'Ativa',
          'Criado em',
          'Atualizado em',
        ],
        ...data.accounts.map((item) => [
          item.id,
          item.name,
          item.initialBalance,
          item.isActive,
          item.createdAt,
          item.updatedAt,
        ]),
      ],
    },
    {
      name: SHEETS.categories,
      data: [
        ['ID', 'Nome', 'Movimentação', 'Ativa', 'Criado em', 'Atualizado em'],
        ...data.categories.map((item) => [
          item.id,
          item.name,
          item.direction,
          item.isActive,
          item.createdAt,
          item.updatedAt,
        ]),
      ],
    },
    {
      name: SHEETS.transactionTypes,
      data: [
        ['ID', 'Nome', 'Movimentação', 'Ativa', 'Criado em', 'Atualizado em'],
        ...data.transactionTypes.map((item) => [
          item.id,
          item.name,
          item.direction,
          item.isActive,
          item.createdAt,
          item.updatedAt,
        ]),
      ],
    },
    {
      name: SHEETS.settings,
      data: [
        ['Chave', 'Valor'],
        ...data.settings.map((item) => [
          item.key,
          JSON.stringify(item.value) ?? 'null',
        ]),
      ],
    },
  ]

  for (const sheet of sheets) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(sheet.data),
      sheet.name,
    )
  }

  return workbook
}

export async function createBackupBlob(): Promise<Blob> {
  const [
    transactions,
    transfers,
    accounts,
    categories,
    transactionTypes,
    settings,
  ] = await Promise.all([
    db.transactions.toArray(),
    db.transfers.toArray(),
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactionTypes.toArray(),
    db.settings.toArray(),
  ])

  const workbook = createWorkbook({
    transactions,
    transfers,
    accounts,
    categories,
    transactionTypes,
    settings,
  })

  const content = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  }) as ArrayBuffer

  return new Blob([content], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

function getRows(
  workbook: XLSX.WorkBook,
  sheetName: string,
  requiredHeaders: string[],
): Record<string, unknown>[] {
  const sheet = workbook.Sheets[sheetName]

  if (!sheet) {
    throw new Error(`A aba "${sheetName}" não foi encontrada.`)
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    blankrows: false,
  })

  const headers = matrix[0]

  if (
    !headers ||
    !requiredHeaders.every((header) => headers.includes(header))
  ) {
    throw new Error(
      `A estrutura da aba "${sheetName}" é inválida. ` +
      `Esperado: ${JSON.stringify(requiredHeaders)}. ` +
      `Encontrado: ${JSON.stringify(headers)}.`,
    )
  }

  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: true,
  })
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`O campo "${field}" contém um valor inválido.`)
  }

  return value
}

function requiredNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new Error(`O campo "${field}" contém um valor inválido.`)
  }

  return value
}

function requiredBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`O campo "${field}" contém um valor inválido.`)
  }

  return value
}

function requiredDirection(
  value: unknown,
  field: string,
): 'income' | 'expense' {
  if (value !== 'income' && value !== 'expense') {
    throw new Error(`O campo "${field}" contém uma direção inválida.`)
  }

  return value
}

function validateUniqueIds(items: { id: string }[], label: string): void {
  const ids = new Set(items.map((item) => item.id))

  if (ids.size !== items.length) {
    throw new Error(`Existem IDs duplicados em ${label}.`)
  }
}

function validateRelationships(data: BackupData): void {
  const accounts = new Set(data.accounts.map((item) => item.id))

  const categories = new Map(
    data.categories.map((item) => [item.id, item.direction]),
  )

  const types = new Map(
    data.transactionTypes.map((item) => [item.id, item.direction]),
  )

  for (const transaction of data.transactions) {
    if (!accounts.has(transaction.accountId)) {
      throw new Error(
        `A transação "${transaction.description}" possui uma conta inexistente.`,
      )
    }

    if (
      transaction.categoryId !== null &&
      categories.get(transaction.categoryId) !== transaction.direction
    ) {
      throw new Error(
        `A transação "${transaction.description}" possui uma categoria inválida.`,
      )
    }

    if (types.get(transaction.typeId) !== transaction.direction) {
      throw new Error(
        `A transação "${transaction.description}" possui um tipo inválido.`,
      )
    }
  }

  for (const transfer of data.transfers) {
    if (!accounts.has(transfer.fromAccountId)) {
      throw new Error(
        `A transferência "${transfer.description}" possui uma conta de origem inexistente.`,
      )
    }

    if (!accounts.has(transfer.toAccountId)) {
      throw new Error(
        `A transferência "${transfer.description}" possui uma conta de destino inexistente.`,
      )
    }

    if (transfer.fromAccountId === transfer.toAccountId) {
      throw new Error(
        `A transferência "${transfer.description}" utiliza a mesma conta como origem e destino.`,
      )
    }

    if (!Number.isSafeInteger(transfer.amount) || transfer.amount <= 0) {
      throw new Error(
        `A transferência "${transfer.description}" possui um valor inválido.`,
      )
    }
  }
}

export async function readBackupFile(file: File): Promise<BackupData> {
  let workbook: XLSX.WorkBook

  try {
    const content = await file.arrayBuffer()
    workbook = XLSX.read(content, { type: 'array' })
  } catch {
    throw new Error('Não foi possível ler o arquivo selecionado.')
  }

  const metadata = getRows(workbook, SHEETS.metadata, [
    'campo',
    'valor',
  ])

  const version = metadata.find(
    (item) => item.campo === 'versao',
  )?.valor

  if (
    version !== BACKUP_VERSION &&
    version !== LEGACY_BACKUP_VERSION
  ) {
    throw new Error('A versão da planilha não é compatível com o aplicativo.')
  }

  const transactions = getRows(workbook, SHEETS.transactions, [
    'ID',
    'Descrição',
    'Data',
    'Movimentação',
    'Valor (centavos)',
    'ID da conta',
    'ID da categoria',
    'ID do tipo',
    'Criado em',
    'Atualizado em',
  ]).map((item): Transaction => ({
    id: requiredString(item['ID'], 'ID'),
    description: requiredString(item['Descrição'], 'Descrição'),
    date: parseBrazilianDate(item['Data']),
    direction: requiredDirection(item['Movimentação'], 'Movimentação'),
    amount: requiredNumber(item['Valor (centavos)'], 'Valor'),
    accountId: requiredString(item['ID da conta'], 'ID da conta'),
    categoryId:
      item['ID da categoria'] === null
        ? null
        : requiredString(item['ID da categoria'], 'ID da categoria'),
    typeId: requiredString(item['ID do tipo'], 'ID do tipo'),
    createdAt: requiredString(item['Criado em'], 'Criado em'),
    updatedAt: requiredString(item['Atualizado em'], 'Atualizado em'),
  }))

  const transfers: Transfer[] =
    version === LEGACY_BACKUP_VERSION
      ? []
      : getRows(workbook, SHEETS.transfers, [
          'ID',
          'Descrição',
          'Data',
          'Valor (centavos)',
          'ID da conta de origem',
          'ID da conta de destino',
          'Criado em',
          'Atualizado em',
        ]).map((item) => ({
          id: requiredString(item['ID'], 'ID'),
          description: requiredString(item['Descrição'], 'Descrição'),
          date: parseBrazilianDate(item['Data']),
          amount: requiredNumber(item['Valor (centavos)'], 'Valor'),
          fromAccountId: requiredString(
            item['ID da conta de origem'],
            'Conta de origem',
          ),
          toAccountId: requiredString(
            item['ID da conta de destino'],
            'Conta de destino',
          ),
          createdAt: requiredString(item['Criado em'], 'Criado em'),
          updatedAt: requiredString(item['Atualizado em'], 'Atualizado em'),
        }))

  const accounts = getRows(workbook, SHEETS.accounts, [
    'ID',
    'Nome',
    'Saldo inicial (centavos)',
    'Ativa',
    'Criado em',
    'Atualizado em',
  ]).map((item): Account => ({
    id: requiredString(item['ID'], 'ID'),
    name: requiredString(item['Nome'], 'Nome'),
    initialBalance: requiredNumber(
      item['Saldo inicial (centavos)'],
      'Saldo inicial',
    ),
    isActive: requiredBoolean(item['Ativa'], 'Ativa'),
    createdAt: requiredString(item['Criado em'], 'Criado em'),
    updatedAt: requiredString(item['Atualizado em'], 'Atualizado em'),
  }))

  const categories = getRows(workbook, SHEETS.categories, [
    'ID',
    'Nome',
    'Movimentação',
    'Ativa',
    'Criado em',
    'Atualizado em',
  ]).map((item): Category => ({
    id: requiredString(item['ID'], 'ID'),
    name: requiredString(item['Nome'], 'Nome'),
    direction: requiredDirection(item['Movimentação'], 'Movimentação'),
    isActive: requiredBoolean(item['Ativa'], 'Ativa'),
    createdAt: requiredString(item['Criado em'], 'Criado em'),
    updatedAt: requiredString(item['Atualizado em'], 'Atualizado em'),
  }))

  const transactionTypes = getRows(workbook, SHEETS.transactionTypes, [
    'ID',
    'Nome',
    'Movimentação',
    'Ativa',
    'Criado em',
    'Atualizado em',
  ]).map((item): TransactionType => ({
    id: requiredString(item['ID'], 'ID'),
    name: requiredString(item['Nome'], 'Nome'),
    direction: requiredDirection(item['Movimentação'], 'Movimentação'),
    isActive: requiredBoolean(item['Ativa'], 'Ativa'),
    createdAt: requiredString(item['Criado em'], 'Criado em'),
    updatedAt: requiredString(item['Atualizado em'], 'Atualizado em'),
  }))

  const settings = getRows(workbook, SHEETS.settings, [
    'Chave',
    'Valor',
  ]).map((item): AppSetting => {
    const key = requiredString(item['Chave'], 'Chave')
    const value = requiredString(item['Valor'], 'Valor')

    try {
      return {
        key,
        value: JSON.parse(value) as unknown,
      }
    } catch {
      throw new Error(`A configuração "${key}" contém um valor inválido.`)
    }
  })

  const data: BackupData = {
    transactions,
    transfers,
    accounts,
    categories,
    transactionTypes,
    settings,
  }

  validateUniqueIds(transactions, 'transações')
  validateUniqueIds(transfers, 'transferências')
  validateUniqueIds(accounts, 'contas')
  validateUniqueIds(categories, 'categorias')
  validateUniqueIds(transactionTypes, 'tipos')

  const settingKeys = new Set(settings.map((item) => item.key))

  if (settingKeys.size !== settings.length) {
    throw new Error('Existem configurações duplicadas na planilha.')
  }

  validateRelationships(data)

  return data
}

export async function restoreBackup(data: BackupData): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.transactions,
      db.transfers,
      db.accounts,
      db.categories,
      db.transactionTypes,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.transactions.clear(),
        db.transfers.clear(),
        db.accounts.clear(),
        db.categories.clear(),
        db.transactionTypes.clear(),
        db.settings.clear(),
      ])

      await Promise.all([
        db.transactions.bulkAdd(data.transactions),
        db.transfers.bulkAdd(data.transfers),
        db.accounts.bulkAdd(data.accounts),
        db.categories.bulkAdd(data.categories),
        db.transactionTypes.bulkAdd(data.transactionTypes),
        db.settings.bulkAdd(data.settings),
      ])
    },
  )
}
