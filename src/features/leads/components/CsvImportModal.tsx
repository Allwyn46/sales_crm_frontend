import { useState, useRef } from 'react'
import {
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Download,
  AlertCircle,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { CsvImport, MetaOptions } from '../types'
import { leadsApi } from '../api/leadsApi'

interface CsvImportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  metaOptions?: MetaOptions
  onImportComplete?: () => void
}

export function CsvImportModal({
  open,
  onOpenChange,
  metaOptions,
  onImportComplete,
}: CsvImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [stageId, setStageId] = useState<string>('')
  const [sourceId, setSourceId] = useState<string>('')
  const [assignedToId, setAssignedToId] = useState<string>('')
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<CsvImport | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const resetState = () => {
    setFile(null)
    setStageId('')
    setSourceId('')
    setAssignedToId('')
    setError(null)
    setImportResult(null)
  }

  const handleClose = () => {
    resetState()
    onOpenChange(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0]
      if (!selected.name.endsWith('.csv')) {
        setError('Please select a valid .csv file')
        return
      }
      setFile(selected)
      setError(null)
    }
  }

  const downloadSampleCsv = () => {
    const csvContent =
      'name,phone,email,company,status,source,value,notes\n' +
      'Alice Walker,+15559871122,alice@techsolutions.com,Tech Solutions,new,website,7500,Needs enterprise quoting\n' +
      'Bob Johnson,+15559873344,bob@retailhub.io,Retail Hub,new,referral,3200,Referred by partner\n' +
      'Carol Davis,+15559875566,,Davis Consulting,new,phone,1500,Inquiry from ad campaign'

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'leads_import_sample.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please choose a CSV file to upload')
      return
    }

    try {
      setIsUploading(true)
      setError(null)

      const formData = new FormData()
      formData.append('file', file)
      if (stageId) formData.append('stage_id', stageId)
      if (sourceId) formData.append('source_id', sourceId)
      if (assignedToId) formData.append('assigned_to_id', assignedToId)

      const res = await leadsApi.importCsv(formData)
      setImportResult(res.data)
      if (onImportComplete) {
        onImportComplete()
      }
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'message' in err) {
        setError((err as { message: string }).message)
      } else {
        setError('Failed to import CSV. Ensure columns match the sample format.')
      }
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent onClose={handleClose} className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Leads from CSV</DialogTitle>
          <DialogDescription>
            Bulk import leads into your sales pipeline. Duplicate phone/email numbers will be automatically detected.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!importResult ? (
          <div className="space-y-5">
            {/* Download template helper */}
            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F] bg-zinc-50 dark:bg-[#101114] p-3 text-xs">
              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                <FileText className="h-4 w-4 text-[#E84606] dark:text-[#FF6838]" />
                <span>Columns: name, phone, email, company, status, source, value, notes</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={downloadSampleCsv}
              >
                <Download className="h-3.5 w-3.5" />
                Sample CSV
              </Button>
            </div>

            {/* File Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-xl border-2 border-dashed border-zinc-300 dark:border-[#1A1A1F] hover:border-[#E84606] dark:hover:border-[#FF6838] p-8 text-center transition-colors bg-white dark:bg-[#000000]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-col items-center">
                <Upload className="h-8 w-8 text-zinc-400 mb-2" />
                {file ? (
                  <div>
                    <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                      {file.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {(file.size / 1024).toFixed(1)} KB — Click to change file
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Click to browse or drag and drop your .csv file here
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">UTF-8 encoded comma-separated file</p>
                  </div>
                )}
              </div>
            </div>

            {/* Ingestion Default Overrides */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="import-stage" className="text-xs">
                  Default Stage
                </Label>
                <Select
                  id="import-stage"
                  className="h-8 text-xs"
                  value={stageId}
                  onChange={(e) => setStageId(e.target.value)}
                >
                  <option value="">System Default</option>
                  {metaOptions?.stages?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="import-source" className="text-xs">
                  Default Source
                </Label>
                <Select
                  id="import-source"
                  className="h-8 text-xs"
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                >
                  <option value="">Unspecified</option>
                  {metaOptions?.sources?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="import-assignee" className="text-xs">
                  Default Assignee
                </Label>
                <Select
                  id="import-assignee"
                  className="h-8 text-xs"
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {metaOptions?.users?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose} disabled={isUploading}>
                Cancel
              </Button>
              <Button onClick={handleUpload} disabled={!file || isUploading}>
                {isUploading ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    Processing CSV...
                  </>
                ) : (
                  'Start Ingestion'
                )}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          /* Ingestion Report Screen */
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F] p-3 bg-zinc-50 dark:bg-[#101114]">
                <p className="text-xs text-zinc-500">Total Rows</p>
                <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  {importResult.total_rows}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 p-3 bg-emerald-50/50 dark:bg-emerald-950/20">
                <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Imported
                </p>
                <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {importResult.imported_rows}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 p-3 bg-amber-50/50 dark:bg-amber-950/20">
                <p className="text-xs text-amber-700 dark:text-amber-400 flex items-center justify-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Duplicates
                </p>
                <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {importResult.duplicate_rows}
                </p>
              </div>
              <div className="rounded-lg border border-red-200 dark:border-red-900/50 p-3 bg-red-50/50 dark:bg-red-950/20">
                <p className="text-xs text-red-700 dark:text-red-400 flex items-center justify-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Failed
                </p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">
                  {importResult.failed_rows}
                </p>
              </div>
            </div>

            {/* Error Report Details */}
            {importResult.errors && importResult.errors.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                  Ingestion Issues ({importResult.errors.length})
                </h4>
                <div className="max-h-52 overflow-y-auto rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">Row</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Reason</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importResult.errors.map((err, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-mono text-xs">{err.row}</TableCell>
                          <TableCell className="text-xs">
                            {err.name || err.phone || '—'}
                          </TableCell>
                          <TableCell className="text-xs text-red-600 dark:text-red-400">
                            {err.reason}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-4 text-center text-sm text-emerald-800 dark:text-emerald-300">
                All records processed successfully without formatting errors!
              </div>
            )}

            <DialogFooter>
              <Button onClick={handleClose}>Done</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
