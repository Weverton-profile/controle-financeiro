import { useEffect, useState } from 'react'
import { Plus, Tags, Power } from 'lucide-react'
import {
  createCategory,
  createTransactionType,
  deactivateCategory,
  deactivateTransactionType,
  getCategories,
  getTransactionTypes,
} from '../../services/categories'
import type {
  Category,
  TransactionType,
  TransactionDirection,
} from '../../types/finance'

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [types, setTypes] = useState<TransactionType[]>([])

  const [categoryName, setCategoryName] = useState('')
  const [categoryDirection, setCategoryDirection] =
    useState<TransactionDirection>('expense')

  const [typeName, setTypeName] = useState('')
  const [typeDirection, setTypeDirection] =
    useState<TransactionDirection>('expense')

  const [error, setError] = useState('')
  const [activeForm, setActiveForm] = useState<'category' | 'type' | null>(null)

  async function loadData() {
    const [categoryData, typeData] = await Promise.all([
      getCategories(),
      getTransactionTypes(),
    ])

    setCategories(categoryData)
    setTypes(typeData)
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleCategorySubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!categoryName.trim()) {
      setError('Informe o nome da categoria.')
      return
    }

    try {
      await createCategory({
        name: categoryName,
        direction: categoryDirection,
      })

      setCategoryName('')
      setActiveForm(null)
      await loadData()
    } catch (err) {
      console.error(err)
      setError('Não foi possível cadastrar a categoria.')
    }
  }

  async function handleTypeSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setError('')

    if (!typeName.trim()) {
      setError('Informe o nome do tipo.')
      return
    }

    try {
      await createTransactionType({
        name: typeName,
        direction: typeDirection,
      })

      setTypeName('')
      setActiveForm(null)
      await loadData()
    } catch (err) {
      console.error(err)
      setError('Não foi possível cadastrar o tipo.')
    }
  }

  async function handleDeactivateCategory(id: string) {
    if (!window.confirm('Deseja desativar esta categoria?')) return

    await deactivateCategory(id)
    await loadData()
  }

  async function handleDeactivateType(id: string) {
    if (!window.confirm('Deseja desativar este tipo?')) return

    await deactivateTransactionType(id)
    await loadData()
  }

  function directionLabel(direction: TransactionDirection) {
    return direction === 'income' ? 'Entrada' : 'Despesa'
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">
          Categorias e tipos
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Organize suas entradas e despesas.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Categorias</h3>
              <p className="mt-1 text-xs text-slate-500">
                Classifique suas movimentações.
              </p>
            </div>

            <button
              onClick={() => {
                setActiveForm(activeForm === 'category' ? null : 'category')
                setError('')
              }}
              className="flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-sm text-white hover:bg-purple-700"
            >
              <Plus size={16} />
              Nova
            </button>
          </div>

          {activeForm === 'category' && (
            <form onSubmit={handleCategorySubmit} className="mb-5 space-y-3">
              <input
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="Nome da categoria"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />

              <select
                value={categoryDirection}
                onChange={(event) =>
                  setCategoryDirection(event.target.value as TransactionDirection)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="expense">Despesa</option>
                <option value="income">Entrada</option>
              </select>

              <button className="rounded-lg bg-purple-600 px-4 py-2 text-sm text-white">
                Salvar categoria
              </button>
            </form>
          )}

          <div className="space-y-3">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
              >
                <div className="flex items-center gap-3">
                  <Tags size={18} className="text-purple-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {category.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {directionLabel(category.direction)}
                    </p>
                  </div>
                </div>

                {category.isActive ? (
                  <button
                    onClick={() => handleDeactivateCategory(category.id)}
                    title="Desativar categoria"
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Power size={17} />
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Inativa</span>
                )}
              </div>
            ))}

            {categories.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-400">
                Nenhuma categoria cadastrada.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Tipos</h3>
              <p className="mt-1 text-xs text-slate-500">
                Defina a natureza das movimentações.
              </p>
            </div>

            <button
              onClick={() => {
                setActiveForm(activeForm === 'type' ? null : 'type')
                setError('')
              }}
              className="flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-sm text-white hover:bg-purple-700"
            >
              <Plus size={16} />
              Novo
            </button>
          </div>

          {activeForm === 'type' && (
            <form onSubmit={handleTypeSubmit} className="mb-5 space-y-3">
              <input
                value={typeName}
                onChange={(event) => setTypeName(event.target.value)}
                placeholder="Nome do tipo"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />

              <select
                value={typeDirection}
                onChange={(event) =>
                  setTypeDirection(event.target.value as TransactionDirection)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="expense">Despesa</option>
                <option value="income">Entrada</option>
              </select>

              <button className="rounded-lg bg-purple-600 px-4 py-2 text-sm text-white">
                Salvar tipo
              </button>
            </form>
          )}

          <div className="space-y-3">
            {types.map((type) => (
              <div
                key={type.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    {type.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {directionLabel(type.direction)}
                  </p>
                </div>

                {type.isActive ? (
                  <button
                    onClick={() => handleDeactivateType(type.id)}
                    title="Desativar tipo"
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Power size={17} />
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Inativo</span>
                )}
              </div>
            ))}

            {types.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-400">
                Nenhum tipo cadastrado.
              </p>
            )}
          </div>
        </section>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
