import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Loader } from '@/components/ui/loader'
import { useLanguage, useT } from '@/lib/i18n'
import { prepareExcel, preparePdf, type PreparedExport } from './export-answer'

/** Rows shown in the Excel preview; the file has all of them */
const PREVIEW_ROWS = 200

/**
 * Export of an answer: the PDF pages or the Excel sheet are shown first, and saved only when the user presses
 * Download. Names and mobiles in it come straight from the office's records, never through the AI.
 */
export function ExportPreview({
  kind,
  answer,
  question,
  onClose,
}: {
  kind: 'pdf' | 'excel'
  answer: string
  question: string
  onClose: () => void
}) {
  const t = useT()
  const { language } = useLanguage()
  const [prepared, setPrepared] = useState<PreparedExport | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    ;(kind === 'pdf' ? preparePdf : prepareExcel)(answer, question, language)
      .then((p) => live && setPrepared(p))
      .catch(
        (e: unknown) => live && setError(e instanceof Error ? e.message : t('chat.exportFailed')),
      )
    return () => {
      live = false
    }
  }, [kind, answer, question, language, t])

  const Icon = kind === 'pdf' ? FileText : FileSpreadsheet
  const save = () => {
    if (!prepared) return
    prepared.save()
    toast.success(kind === 'pdf' ? t('chat.pdfDone') : t('chat.excelDone'))
    onClose()
  }

  return (
    <Dialog
      open
      size="xl"
      onClose={onClose}
      title={kind === 'pdf' ? t('chat.previewPdf') : t('chat.previewExcel')}
      description={
        prepared
          ? `${prepared.fileName}${prepared.people ? ` · ${t('chat.withPeople', { count: prepared.people })}` : ''}`
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('chat.close')}
          </Button>
          <Button size="sm" disabled={!prepared} onClick={save}>
            <Download className="size-3.5" aria-hidden />
            {kind === 'pdf' ? t('chat.downloadPdf') : t('chat.downloadExcel')}
          </Button>
        </>
      }
    >
      {error ? (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      ) : !prepared ? (
        <div className="flex h-72 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
          <Icon className="size-8 text-primary/60" aria-hidden />
          <Loader variant="inline" label={t('chat.preparing')} />
        </div>
      ) : prepared.pages ? (
        <div className="-mx-1 flex max-h-[65vh] flex-col items-center gap-4 overflow-y-auto rounded-lg bg-muted/60 p-4">
          {prepared.pages.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={t('chat.pageOf', { page: i + 1, pages: prepared.pages!.length })}
              className="w-full max-w-[720px] rounded-sm bg-white shadow-raised ring-1 ring-border"
            />
          ))}
        </div>
      ) : (
        <div className="max-h-[65vh] overflow-auto rounded-lg border">
          <table className="w-full border-collapse text-xs">
            <tbody>
              {prepared.rows!.slice(0, PREVIEW_ROWS).map((row, i) => (
                <tr key={i} className="even:bg-muted/30">
                  <td className="w-10 border-r bg-muted/60 px-2 py-1 text-right text-[10px] text-muted-foreground tabular-nums">
                    {i + 1}
                  </td>
                  {row.length === 0 ? (
                    <td className="h-6" />
                  ) : (
                    row.map((cell, j) => (
                      <td key={j} className="border-r px-2 py-1 whitespace-nowrap">
                        {String(cell ?? '')}
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {prepared.rows!.length > PREVIEW_ROWS && (
            <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">
              {t('chat.moreRows', { count: prepared.rows!.length - PREVIEW_ROWS })}
            </p>
          )}
        </div>
      )}
    </Dialog>
  )
}
