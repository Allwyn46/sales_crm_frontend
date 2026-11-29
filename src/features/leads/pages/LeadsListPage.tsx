import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Upload, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '../api/leadsApi'
import type { Lead, LeadFilters } from '../types'
import type { LeadFormData } from '../leadSchemas'
import { LeadPresetTabs, type LeadViewType } from '../components/LeadPresetTabs'
import { LeadTable } from '../components/LeadTable'
import { LeadBulkBar } from '../components/LeadBulkBar'
import { LeadFormDialog } from '../components/LeadFormDialog'
import { CsvImportModal } from '../components/CsvImportModal'

export default function LeadsListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, isAdmin, isManager } = useAuth()
  const queryClient = useQueryClient()

  // Selection state
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([])

  // Modal dialog states
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [isImportOpen, setIsImportOpen] = useState(false)

  // URL Query Parameters
  const view = (searchParams.get('view') as LeadViewType) || 'all'
  const search = searchParams.get('search') || ''
  const stageId = searchParams.get('stage_id') ? Number(searchParams.get('stage_id')) : undefined
  const sourceId = searchParams.get('source_id') ? Number(searchParams.get('source_id')) : undefined
  const tagId = searchParams.get('tag') ? Number(searchParams.get('tag')) : undefined
  const sort = searchParams.get('sort') || '-created_at'
  const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1
  const perPage = searchParams.get('per_page') ? Number(searchParams.get('per_page')) : 15

  // Construct filters based on current tab view and inputs
  const filters = useMemo<LeadFilters>(() => {
    const f: LeadFilters = {
      search: search || undefined,
      stage_id: stageId,
      source_id: sourceId,
      tag: tagId,
      sort,
      page,
      per_page: perPage,
      view,
    }

    if (view === 'my_leads') {
      f.assigned_to_id = user?.id
    } else if (view === 'unassigned') {
      f.unassigned = true
    } else if (view === 'duplicates') {
      f.is_duplicate = true
    }

    return f
  }, [view, search, stageId, sourceId, tagId, sort, page, perPage, user?.id])

  // Fetch Meta Options
  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 5 * 60 * 1000,
  })

  // Fetch Leads List
  const {
    data: leadsData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['leads', filters],
    queryFn: () => leadsApi.getLeads(filters),
  })

  // URL state update helpers
  const updateQueryParam = (updates: Record<string, string | number | undefined | null>) => {
    const newParams = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, val]) => {
      if (val === undefined || val === null || val === '') {
        newParams.delete(key)
      } else {
        newParams.set(key, String(val))
      }
    })
    setSearchParams(newParams)
  }

  const handleViewChange = (newView: LeadViewType) => {
    setSelectedLeadIds([])
    updateQueryParam({ view: newView, page: 1 })
  }

  const handleSearchChange = (val: string) => {
    updateQueryParam({ search: val || undefined, page: 1 })
  }

  const handleSortChange = (field: string) => {
    const nextSort = sort === field ? `-${field}` : field
    updateQueryParam({ sort: nextSort, page: 1 })
  }

  const handlePageChange = (newPage: number) => {
    updateQueryParam({ page: newPage })
  }

  const handlePerPageChange = (newPerPage: number) => {
    updateQueryParam({ per_page: newPerPage, page: 1 })
  }

  const clearAllFilters = () => {
    const newParams = new URLSearchParams()
    if (view !== 'all') newParams.set('view', view)
    setSearchParams(newParams)
  }

  const hasActiveFilters = Boolean(search || stageId || sourceId || tagId)

  // Mutations
  const createLeadMutation = useMutation({
    mutationFn: (data: LeadFormData) => leadsApi.createLead(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      if (res.data.is_duplicate) {
        toast.warning(`Lead "${res.data.name}" created (flagged as duplicate)`)
      } else {
        toast.success(`Lead "${res.data.name}" created successfully`)
      }
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Failed to create lead'
      toast.error(msg)
    },
  })

  const updateLeadMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<LeadFormData> }) =>
      leadsApi.updateLead(id, data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success(`Lead "${res.data.name}" updated successfully`)
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Failed to update lead'
      toast.error(msg)
    },
  })

  const deleteLeadMutation = useMutation({
    mutationFn: (id: number) => leadsApi.deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Lead deleted successfully')
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Failed to delete lead.'
      toast.error(msg)
    },
  })

  const bulkStageMutation = useMutation({
    mutationFn: ({ leadIds, stageId }: { leadIds: number[]; stageId: number }) =>
      leadsApi.bulkUpdateStage(leadIds, stageId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      setSelectedLeadIds([])
      toast.success(`Updated stage for ${res.updated_count} lead(s)`)
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Bulk stage update failed.'
      toast.error(msg)
    },
  })

  const bulkAssignMutation = useMutation({
    mutationFn: ({ leadIds, agentId }: { leadIds: number[]; agentId: number | null }) =>
      leadsApi.bulkAssignLeads(leadIds, agentId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      setSelectedLeadIds([])
      toast.success(`Assigned ${res.updated_count} lead(s)`)
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Bulk assignment failed.'
      toast.error(msg)
    },
  })

  const handleOpenCreate = () => {
    setEditingLead(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (lead: Lead) => {
    setEditingLead(lead)
    setIsFormOpen(true)
  }

  const handleDeleteLead = async (lead: Lead) => {
    if (window.confirm(`Are you sure you want to delete lead "${lead.name}"?`)) {
      await deleteLeadMutation.mutateAsync(lead.id)
    }
  }

  const handleFormSubmit = async (data: LeadFormData) => {
    if (editingLead) {
      await updateLeadMutation.mutateAsync({ id: editingLead.id, data })
    } else {
      await createLeadMutation.mutateAsync(data)
    }
  }

  const canManageAssign = isAdmin || isManager
  const canDelete = isAdmin || isManager

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Leads Management
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Capture, track, qualify, and convert your sales prospects.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManageAssign && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setIsImportOpen(true)}
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
          )}
          <Button size="sm" className="gap-2" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Preset View Tabs */}
      <LeadPresetTabs
        currentView={view}
        onViewChange={handleViewChange}
        isAgentOnly={!canManageAssign}
        counts={{
          all: view === 'all' ? leadsData?.meta?.total : undefined,
        }}
      />

      {/* Search and Filters Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search by name, phone, email, or company..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9 pr-8 h-9 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-row items-center gap-2 flex-wrap">
          {/* Stage Filter */}
          <Select
            containerClassName="w-36"
            className="h-9 text-xs"
            value={stageId || ''}
            onChange={(e) => updateQueryParam({ stage_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Stages</option>
            {metaData?.data.stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name}
              </option>
            ))}
          </Select>

          {/* Source Filter */}
          <Select
            containerClassName="w-36"
            className="h-9 text-xs"
            value={sourceId || ''}
            onChange={(e) => updateQueryParam({ source_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Sources</option>
            {metaData?.data.sources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.name}
              </option>
            ))}
          </Select>

          {/* Tag Filter */}
          <Select
            containerClassName="w-32"
            className="h-9 text-xs"
            value={tagId || ''}
            onChange={(e) => updateQueryParam({ tag: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Tags</option>
            {metaData?.data.tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </Select>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-9 text-xs text-zinc-500 hover:text-zinc-900 gap-1"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Main Table */}
      {isError ? (
        <Alert variant="destructive">
          <AlertDescription>
            Failed to load leads: {error instanceof Error ? error.message : 'Unknown server error'}
          </AlertDescription>
        </Alert>
      ) : (
        <LeadTable
          leads={leadsData?.data || []}
          pagination={leadsData?.meta}
          isLoading={isLoading}
          selectedIds={selectedLeadIds}
          onSelectionChange={setSelectedLeadIds}
          onSortChange={handleSortChange}
          currentSort={sort}
          onPageChange={handlePageChange}
          onPerPageChange={handlePerPageChange}
          onEditLead={handleOpenEdit}
          onDeleteLead={handleDeleteLead}
          canDelete={canDelete}
        />
      )}

      {/* Floating Bulk Action Bar */}
      <LeadBulkBar
        selectedCount={selectedLeadIds.length}
        stages={metaData?.data.stages || []}
        agents={metaData?.data.users || []}
        canAssign={canManageAssign}
        onBulkStage={async (id) => {
          await bulkStageMutation.mutateAsync({ leadIds: selectedLeadIds, stageId: id })
        }}
        onBulkAssign={async (id) => {
          await bulkAssignMutation.mutateAsync({ leadIds: selectedLeadIds, agentId: id })
        }}
        onClearSelection={() => setSelectedLeadIds([])}
        isSubmitting={bulkStageMutation.isPending || bulkAssignMutation.isPending}
      />

      {/* Create / Edit Modal Dialog */}
      <LeadFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        lead={editingLead}
        metaOptions={metaData?.data}
        canAssign={canManageAssign}
        onSubmit={handleFormSubmit}
      />

      {/* CSV Bulk Ingestion Modal */}
      <CsvImportModal
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        metaOptions={metaData?.data}
        onImportComplete={() => {
          queryClient.invalidateQueries({ queryKey: ['leads'] })
        }}
      />
    </div>
  )
}
