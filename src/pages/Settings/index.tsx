import { useState } from 'react'
import {
  Download,
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import {
  createBackupBlob,
  readBackupFile,
  restoreBackup,
  type BackupData,
} from '../../services/backup'

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function getFilename(prefix: string) {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${prefix}-${year}-${month}-${day}.xlsx`
}

export default function Settings() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pendingData, setPendingData] = useState<BackupData | null>(null)
  const [pendingBackup, setPendingBackup] = useState<Blob | null>(null)
  const [fileName, setFileName] = useState('')

  async function handleExport() {
    try {
      setLoading(true)
      setError('')
      setMessage('')

      const blob = await createBackupBlob()

      downloadBlob(blob, getFilename('controle-financeiro'))

      setMessage('Backup exportado com sucesso!')
    } catch {
      setError('Não foi possível exportar os dados.')
    } finally {
      setLoading(false)
    }
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0]

    setPendingData(null)
    setPendingBackup(null)
    setMessage('')
    setError('')

    if (!file) return

    try {
      setLoading(true)

      const data = await readBackupFile(file)
      const backup = await createBackupBlob()

      setPendingData(data)
      setPendingBackup(backup)
      setFileName(file.name)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível validar a planilha.',
      )
    } finally {
      setLoading(false)
      event.target.value = ''
    }
  }

  async function handleRestore() {
    if (!pendingData || !pendingBackup) return

    try {
      setLoading(true)
      setError('')
      setMessage('')

      // Baixa uma cópia dos dados atuais antes da substituição.
      downloadBlob(
        pendingBackup,
        getFilename('backup-seguranca'),
      )

      await restoreBackup(pendingData)

      setPendingData(null)
      setPendingBackup(null)
      setFileName('')

      setMessage(
        'Dados restaurados com sucesso! O backup anterior também foi baixado.',
      )
    } catch {
      setError(
        'Não foi possível restaurar os dados. O banco de dados foi preservado.',
      )
    } finally {
      setLoading(false)
    }
  }

  function cancelRestore() {
    setPendingData(null)
    setPendingBackup(null)
    setFileName('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Gerencie seus dados e faça transferências entre dispositivos.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-100 p-3 text-purple-600">
            <FileSpreadsheet size={24} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-800">
              Backup e transferência de dados
            </h2>
            <p className="text-sm text-slate-500">
              Exporte ou importe seus dados utilizando uma planilha Excel.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-slate-800">
              <Download size={20} className="text-green-600" />
              <h3 className="font-semibold">Exportar dados</h3>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Baixe todos os seus registros em uma planilha Excel.
              Você poderá utilizar esse arquivo para transferir seus
              dados para outro dispositivo.
            </p>

            <button
              type="button"
              onClick={handleExport}
              disabled={loading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={18} />
              Exportar planilha
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-slate-800">
              <Upload size={20} className="text-blue-600" />
              <h3 className="font-semibold">Importar dados</h3>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Selecione uma planilha exportada pelo aplicativo para
              restaurar seus dados neste dispositivo.
            </p>

            <label className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-purple-600 px-4 py-3 text-sm font-medium text-purple-600 transition hover:bg-purple-50">
              <Upload size={18} />
              Selecionar planilha
              <input
                type="file"
                accept=".xlsx"
                onChange={handleFileChange}
                disabled={loading}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </section>

      {loading && (
        <div className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
          Processando arquivo, aguarde...
        </div>
      )}

      {pendingData && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={24}
              className="shrink-0 text-amber-600"
            />

            <div>
              <h2 className="font-semibold text-amber-900">
                Confirmar restauração dos dados
              </h2>

              <p className="mt-2 text-sm text-amber-800">
                Você selecionou o arquivo:
              </p>

              <p className="mt-1 break-all text-sm font-medium text-amber-900">
                {fileName}
              </p>

              <p className="mt-3 text-sm text-amber-800">
                Atenção: todos os dados atuais deste dispositivo serão
                substituídos pelos dados da planilha selecionada.
              </p>

              <div className="mt-4 flex items-start gap-2 text-sm text-amber-900">
                <ShieldCheck size={20} className="shrink-0" />
                Uma cópia de segurança dos dados atuais será baixada
                antes da substituição.
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRestore}
                  disabled={loading}
                  className="rounded-lg bg-red-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  Confirmar e restaurar
                </button>

                <button
                  type="button"
                  onClick={cancelRestore}
                  disabled={loading}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-800">
          Sobre o armazenamento
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Seus dados são armazenados localmente neste dispositivo.
          A exportação permite transferi-los para outro dispositivo
          sem utilizar servidores ou serviços de armazenamento em nuvem.
        </p>
      </section>
    </div>
  )
}
