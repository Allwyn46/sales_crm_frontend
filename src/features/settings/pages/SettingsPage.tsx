import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  Edit2,
  GitBranch,
  Globe,
  Lock,
  Plus,
  ReceiptIndianRupee,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table'
import { BillingSettingsForm } from '../components/BillingSettingsForm'
import { settingsApi } from '../settingsApi'
import type { SettingsSource, SettingsStage, SettingsTag, StageType } from '../types'

type SettingsTab = 'stages' | 'sources' | 'tags' | 'billing'

type DeleteTarget =
  | { kind: 'stage'; item: SettingsStage }
  | { kind: 'source'; item: SettingsSource }
  | { kind: 'tag'; item: SettingsTag }

const PRESET_COLORS = [
  '#E84606',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#10B981',
  '#EF4444',
  '#06B6D4',
  '#64748B',
]

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message
  }
  return fallback
}

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<SettingsTab>('stages')

  // Stage modal state
  const [stageModal, setStageModal] = useState<{ open: boolean; editing: SettingsStage | null }>({
    open: false,
    editing: null,
  })
  const [stageName, setStageName] = useState('')
  const [stageColor, setStageColor] = useState('#3B82F6')
  const [stageType, setStageType] = useState<StageType>('open')
  const [stageIsDefault, setStageIsDefault] = useState(false)

  // Source modal state
  const [sourceModal, setSourceModal] = useState<{ open: boolean; editing: SettingsSource | null }>({
    open: false,
    editing: null,
  })
  const [sourceName, setSourceName] = useState('')
  const [sourceActive, setSourceActive] = useState(true)

  // Tag modal state
  const [tagModal, setTagModal] = useState<{ open: boolean; editing: SettingsTag | null }>({
    open: false,
    editing: null,
  })
  const [tagName, setTagName] = useState('')
  const [tagColor, setTagColor] = useState('#3B82F6')

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [migrateToStageId, setMigrateToStageId] = useState<string>('')

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.getAll,
  })

  const stages = useMemo(() => data?.stages ?? [], [data?.stages])
  const sources = useMemo(() => data?.sources ?? [], [data?.sources])
  const tags = useMemo(() => data?.tags ?? [], [data?.tags])

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['settings'] })
    void queryClient.invalidateQueries({ queryKey: ['meta-options'] })
    void queryClient.invalidateQueries({ queryKey: ['leads-pipeline'] })
    void queryClient.invalidateQueries({ queryKey: ['leads'] })
  }

  // Stage mutations
  const saveStageMutation = useMutation({
    mutationFn: async () => {
      if (stageModal.editing) {
        return settingsApi.updateStage(stageModal.editing.id, {
          name: stageName.trim(),
          color: stageColor,
          type: stageType,
          is_default: stageIsDefault,
        })
      }
      return settingsApi.createStage({
        name: stageName.trim(),
        color: stageColor,
        type: stageType,
        is_default: stageIsDefault,
      })
    },
    onSuccess: () => {
      toast.success(stageModal.editing ? 'Stage updated' : 'Stage created')
      setStageModal({ open: false, editing: null })
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save stage')),
  })

  const reorderMutation = useMutation({
    mutationFn: (stageIds: number[]) => settingsApi.reorderStages(stageIds),
    onSuccess: () => {
      toast.success('Pipeline stage order updated')
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to reorder stages')),
  })

  // Source mutations
  const saveSourceMutation = useMutation({
    mutationFn: async () => {
      if (sourceModal.editing) {
        return settingsApi.updateSource(sourceModal.editing.id, {
          name: sourceName.trim(),
          is_active: sourceActive,
        })
      }
      return settingsApi.createSource({
        name: sourceName.trim(),
        is_active: sourceActive,
      })
    },
    onSuccess: () => {
      toast.success(sourceModal.editing ? 'Source updated' : 'Source created')
      setSourceModal({ open: false, editing: null })
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save source')),
  })

  const toggleSourceMutation = useMutation({
    mutationFn: (source: SettingsSource) =>
      settingsApi.updateSource(source.id, { is_active: !source.is_active }),
    onSuccess: () => {
      toast.success('Source status updated')
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update source')),
  })

  // Tag mutations
  const saveTagMutation = useMutation({
    mutationFn: async () => {
      if (tagModal.editing) {
        return settingsApi.updateTag(tagModal.editing.id, {
          name: tagName.trim(),
          color: tagColor,
        })
      }
      return settingsApi.createTag({
        name: tagName.trim(),
        color: tagColor,
      })
    },
    onSuccess: () => {
      toast.success(tagModal.editing ? 'Tag updated' : 'Tag created')
      setTagModal({ open: false, editing: null })
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save tag')),
  })

  // Shared delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (target: DeleteTarget) => {
      if (target.kind === 'stage') {
        await settingsApi.deleteStage(
          target.item.id,
          migrateToStageId ? Number(migrateToStageId) : undefined,
        )
        return
      }
      if (target.kind === 'source') {
        await settingsApi.deleteSource(target.item.id)
        return
      }
      await settingsApi.deleteTag(target.item.id)
    },
    onSuccess: () => {
      toast.success('Item deleted')
      setDeleteTarget(null)
      setMigrateToStageId('')
      invalidateAll()
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete item')),
  })

  const openStageModal = (stage: SettingsStage | null) => {
    setStageName(stage?.name ?? '')
    setStageColor(stage?.color ?? '#3B82F6')
    setStageType(stage?.type ?? 'open')
    setStageIsDefault(stage?.is_default ?? false)
    setStageModal({ open: true, editing: stage })
  }

  const openSourceModal = (source: SettingsSource | null) => {
    setSourceName(source?.name ?? '')
    setSourceActive(source?.is_active ?? true)
    setSourceModal({ open: true, editing: source })
  }

  const openTagModal = (tag: SettingsTag | null) => {
    setTagName(tag?.name ?? '')
    setTagColor(tag?.color || '#3B82F6')
    setTagModal({ open: true, editing: tag })
  }

  const openDeleteDialog = (target: DeleteTarget) => {
    if (target.kind === 'stage' && target.item.leads_count > 0) {
      const fallbackStage = stages.find((s) => s.id !== target.item.id)
      setMigrateToStageId(fallbackStage ? String(fallbackStage.id) : '')
    } else {
      setMigrateToStageId('')
    }
    setDeleteTarget(target)
  }

  const moveStage = (index: number, direction: -1 | 1) => {
    const swapIndex = index + direction
    if (swapIndex < 0 || swapIndex >= stages.length) return
    const nextIds = stages.map((s) => s.id)
    const current = nextIds[index]
    nextIds[index] = nextIds[swapIndex]
    nextIds[swapIndex] = current
    reorderMutation.mutate(nextIds)
  }

  const otherStages = useMemo(() => {
    if (deleteTarget?.kind !== 'stage') return []
    return stages.filter((s) => s.id !== deleteTarget.item.id)
  }, [deleteTarget, stages])

  const openAddForActiveTab = () => {
    if (activeTab === 'stages') openStageModal(null)
    else if (activeTab === 'sources') openSourceModal(null)
    else openTagModal(null)
  }

  const addButtonLabel =
    activeTab === 'stages' ? 'Add Stage' : activeTab === 'sources' ? 'Add Source' : 'Add Tag'

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1680px] mx-auto pt-1 sm:pt-2">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#000000] p-4 md:p-5 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg md:text-xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              Administrative Settings
            </h1>
            <Badge variant="default">Admin Only</Badge>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
            Configure pipeline stages, lead acquisition sources, and CRM tags across the workspace.
          </p>
        </div>

        {activeTab !== 'billing' && (
          <Button size="sm" onClick={openAddForActiveTab}>
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            {addButtonLabel}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center bg-gray-100 dark:bg-[#101114] p-0.5 rounded-lg border border-gray-200 dark:border-[#1A1A1F] self-start text-xs font-medium">
        <button
          type="button"
          onClick={() => setActiveTab('stages')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
            activeTab === 'stages'
              ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
              : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" />
          <span>Pipeline Stages ({stages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
            activeTab === 'sources'
              ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
              : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>Lead Sources ({sources.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tags')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
            activeTab === 'tags'
              ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
              : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
          }`}
        >
          <TagIcon className="h-3.5 w-3.5" />
          <span>Tags ({tags.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('billing')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
            activeTab === 'billing'
              ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
              : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
          }`}
        >
          <ReceiptIndianRupee className="h-3.5 w-3.5" />
          <span>Billing & Tax</span>
        </button>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Failed to Load Settings</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'Unable to fetch settings data.')}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#000000]">
          <Spinner size="lg" label="Loading settings..." />
        </div>
      ) : activeTab === 'stages' ? (
        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-28">Order</TableHead>
                <TableHead>Stage Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Color</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stages.map((stage, idx) => (
                <TableRow key={stage.id}>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-zinc-500 w-5">{idx + 1}.</span>
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Move ${stage.name} up`}
                        disabled={idx === 0 || reorderMutation.isPending}
                        onClick={() => moveStage(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Move ${stage.name} down`}
                        disabled={idx === stages.length - 1 || reorderMutation.isPending}
                        onClick={() => moveStage(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: stage.color }}
                      />
                      <span className="font-medium text-gray-900 dark:text-zinc-100">{stage.name}</span>
                      {stage.is_default && <Badge variant="default">Default</Badge>}
                      {stage.is_system && (
                        <Badge variant="outline">
                          <Lock className="h-2.5 w-2.5 mr-1" />
                          System
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        stage.type === 'won'
                          ? 'success'
                          : stage.type === 'lost'
                            ? 'destructive'
                            : 'secondary'
                      }
                      className="capitalize"
                    >
                      {stage.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-gray-500 dark:text-zinc-400">
                      {stage.color}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {stage.leads_count}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Edit ${stage.name}`}
                        onClick={() => openStageModal(stage)}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Delete ${stage.name}`}
                        disabled={stage.is_system}
                        title={
                          stage.is_system ? 'System stages cannot be deleted' : 'Delete stage'
                        }
                        onClick={() => openDeleteDialog({ kind: 'stage', item: stage })}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      ) : activeTab === 'sources' ? (
        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sources.map((source) => (
                <TableRow key={source.id}>
                  <TableCell className="font-medium text-gray-900 dark:text-zinc-100">
                    {source.name}
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      disabled={toggleSourceMutation.isPending}
                      onClick={() => toggleSourceMutation.mutate(source)}
                      className="cursor-pointer"
                    >
                      <Badge variant={source.is_active ? 'success' : 'outline'}>
                        {source.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </button>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {source.leads_count}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Edit ${source.name}`}
                        onClick={() => openSourceModal(source)}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="iconXs"
                        aria-label={`Delete ${source.name}`}
                        onClick={() => openDeleteDialog({ kind: 'source', item: source })}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      ) : activeTab === 'tags' ? (
        <TableWrapper>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tag Preview</TableHead>
                <TableHead>Color</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tags.map((tag) => {
                const color = tag.color || '#64748B'
                return (
                  <TableRow key={tag.id}>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          borderColor: `${color}55`,
                          backgroundColor: `${color}1A`,
                          color,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {tag.name}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-gray-500 dark:text-zinc-400">
                      {color}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {tag.leads_count}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="iconXs"
                          aria-label={`Edit ${tag.name}`}
                          onClick={() => openTagModal(tag)}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconXs"
                          aria-label={`Delete ${tag.name}`}
                          onClick={() => openDeleteDialog({ kind: 'tag', item: tag })}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableWrapper>
      ) : data?.billing ? (
        <BillingSettingsForm
          initial={data.billing}
          indianStates={data.indian_states || []}
          onSaved={invalidateAll}
        />
      ) : null}

      {/* Stage Form Dialog */}
      <Dialog
        open={stageModal.open}
        onOpenChange={(open) => setStageModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent onClose={() => setStageModal({ open: false, editing: null })}>
          <DialogHeader>
            <DialogTitle>{stageModal.editing ? 'Edit Pipeline Stage' : 'Add Pipeline Stage'}</DialogTitle>
            <DialogDescription>
              Configure stage name, classification type, badge color, and default status.
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!stageName.trim()) return
              saveStageMutation.mutate()
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="stage-name">Stage Name</Label>
              <Input
                id="stage-name"
                value={stageName}
                onChange={(e) => setStageName(e.target.value)}
                placeholder="e.g. Demo Scheduled"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stage-type">Stage Type</Label>
              <Select
                id="stage-type"
                value={stageType}
                disabled={stageModal.editing?.is_system}
                onChange={(e) => setStageType(e.target.value as StageType)}
              >
                <option value="open">Open (Active Pipeline)</option>
                <option value="won">Won (Closed Revenue)</option>
                <option value="lost">Lost (Requires Loss Reason)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stage-color">Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="stage-color"
                  type="color"
                  value={stageColor}
                  onChange={(e) => setStageColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-border-button-default bg-transparent p-0.5"
                />
                <Input
                  value={stageColor}
                  onChange={(e) => setStageColor(e.target.value)}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => setStageColor(hex)}
                    className={`h-5 w-5 rounded-full cursor-pointer border ${
                      stageColor.toUpperCase() === hex
                        ? 'border-white ring-2 ring-[#E84606]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={stageIsDefault}
                onChange={(e) => setStageIsDefault(e.target.checked)}
                className="rounded border-border-button-default"
              />
              <span>Set as default stage for newly created leads</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStageModal({ open: false, editing: null })}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={saveStageMutation.isPending}>
                {stageModal.editing ? 'Save Changes' : 'Create Stage'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Source Form Dialog */}
      <Dialog
        open={sourceModal.open}
        onOpenChange={(open) => setSourceModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent onClose={() => setSourceModal({ open: false, editing: null })}>
          <DialogHeader>
            <DialogTitle>{sourceModal.editing ? 'Edit Lead Source' : 'Add Lead Source'}</DialogTitle>
            <DialogDescription>
              Sources categorize where incoming leads originate across forms and imports.
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!sourceName.trim()) return
              saveSourceMutation.mutate()
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="source-name">Source Name</Label>
              <Input
                id="source-name"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. LinkedIn Inbound"
                required
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sourceActive}
                onChange={(e) => setSourceActive(e.target.checked)}
                className="rounded border-border-button-default"
              />
              <span>Active (available in new lead dropdowns)</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSourceModal({ open: false, editing: null })}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={saveSourceMutation.isPending}>
                {sourceModal.editing ? 'Save Changes' : 'Create Source'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tag Form Dialog */}
      <Dialog
        open={tagModal.open}
        onOpenChange={(open) => setTagModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent onClose={() => setTagModal({ open: false, editing: null })}>
          <DialogHeader>
            <DialogTitle>{tagModal.editing ? 'Edit Tag' : 'Add Tag'}</DialogTitle>
            <DialogDescription>
              Create color-coded tags for filtering and segmenting leads.
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!tagName.trim()) return
              saveTagMutation.mutate()
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="tag-name">Tag Name</Label>
              <Input
                id="tag-name"
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="e.g. Enterprise"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tag-color">Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="tag-color"
                  type="color"
                  value={tagColor}
                  onChange={(e) => setTagColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-border-button-default bg-transparent p-0.5"
                />
                <Input
                  value={tagColor}
                  onChange={(e) => setTagColor(e.target.value)}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select tag color ${hex}`}
                    onClick={() => setTagColor(hex)}
                    className={`h-5 w-5 rounded-full cursor-pointer border ${
                      tagColor.toUpperCase() === hex
                        ? 'border-white ring-2 ring-[#E84606]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTagModal({ open: false, editing: null })}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={saveTagMutation.isPending}>
                {tagModal.editing ? 'Save Changes' : 'Create Tag'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent onClose={() => setDeleteTarget(null)}>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.kind ?? 'Item'}</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-900 dark:text-zinc-100">
                {deleteTarget?.item.name}
              </span>
              ?
            </DialogDescription>
          </DialogHeader>

          {deleteTarget?.kind === 'stage' && deleteTarget.item.leads_count > 0 && (
            <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-xs text-amber-200">
                This stage currently has <strong>{deleteTarget.item.leads_count}</strong> lead(s).
                Select a destination stage to migrate them before deletion:
              </p>
              <Select
                value={migrateToStageId}
                onChange={(e) => setMigrateToStageId(e.target.value)}
                aria-label="Destination stage for leads"
              >
                {otherStages.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name} ({s.type})
                  </option>
                ))}
              </Select>
            </div>
          )}

          {deleteTarget &&
            deleteTarget.kind !== 'stage' &&
            deleteTarget.item.leads_count > 0 && (
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                This item is currently linked to <strong>{deleteTarget.item.leads_count}</strong>{' '}
                lead(s) and will be unlinked automatically.
              </p>
            )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={deleteMutation.isPending}
              disabled={
                deleteTarget?.kind === 'stage' &&
                deleteTarget.item.leads_count > 0 &&
                !migrateToStageId
              }
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
            >
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
