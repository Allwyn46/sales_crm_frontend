import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Download, Upload, Search, RotateCcw } from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import NumberFlow from '@number-flow/react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '../api/leadsApi'
import type { Lead, LeadFilters } from '../types'
import type { LeadFormData } from '../leadSchemas'
import { LeadPresetTabs, type LeadViewType } from '../components/LeadPresetTabs'
import { LeadTable } from '../components/LeadTable'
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

  // Quick bulk selection stage/assign dropdown state
  const [bulkStageId, setBulkStageId] = useState<string>('')
  const [bulkAgentId, setBulkAgentId] = useState<string>('')

  // URL Query Parameters
  const view = (searchParams.get('view') as LeadViewType) || 'all'
  const search = searchParams.get('search') || ''
  const stageId = searchParams.get('stage_id') ? Number(searchParams.get('stage_id')) : undefined
  const sourceId = searchParams.get('source_id') ? Number(searchParams.get('source_id')) : undefined
  const assignedToId = searchParams.get('assigned_to_id')
    ? Number(searchParams.get('assigned_to_id'))
    : undefined
  const sort = searchParams.get('sort') || '-created_at'
  const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1
  const perPage = searchParams.get('per_page') ? Number(searchParams.get('per_page')) : 15

  // Listen for new lead action from header
  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setIsFormOpen(true)
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('action')
      setSearchParams(nextParams, { replace: true })
    }

    const handleOpenNew = () => setIsFormOpen(true)
    window.addEventListener('open-new-lead-dialog', handleOpenNew)
    return () => window.removeEventListener('open-new-lead-dialog', handleOpenNew)
  }, [searchParams, setSearchParams])

  // Construct filters based on current tab view and inputs
  const filters = useMemo<LeadFilters>(() => {
    const f: LeadFilters = {
      search: search || undefined,
      stage_id: stageId,
      source_id: sourceId,
      assigned_to_id: assignedToId,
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
  }, [view, search, stageId, sourceId, assignedToId, sort, page, perPage, user?.id])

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

  const hasActiveFilters = Boolean(search || stageId || sourceId || assignedToId)

  // Mutations
  const createLeadMutation = useMutation({
    mutationFn: (data: LeadFormData) => leadsApi.createLead(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      if (res.data.is_duplicate) {
        toast.info(`Lead "${res.data.name}" created (flagged as duplicate)`)
      } else {
        toast.success(`Lead "${res.data.name}" created successfully`)
      }
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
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
      toast.success(`Lead "${res.data.name}" updated`)
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to update lead'
      toast.error(msg)
    },
  })

  const deleteLeadMutation = useMutation({
    mutationFn: (id: number) => leadsApi.deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Lead deleted')
      setSelectedLeadIds([])
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to delete lead'
      toast.error(msg)
    },
  })

  const bulkStageMutation = useMutation({
    mutationFn: ({ ids, sId }: { ids: number[]; sId: number }) =>
      leadsApi.bulkUpdateStage(ids, sId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success(res.message || `${res.updated_count} leads updated`)
      setSelectedLeadIds([])
      setBulkStageId('')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Bulk stage update failed'
      toast.error(msg)
    },
  })

  const bulkAssignMutation = useMutation({
    mutationFn: ({ ids, aId }: { ids: number[]; aId: number | null }) =>
      leadsApi.bulkAssignLeads(ids, aId),
    onSuccess: (res: { message: string; updated_count: number }) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success(res.message || `${res.updated_count} leads reassigned`)
      setSelectedLeadIds([])
      setBulkAgentId('')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Bulk assign failed'
      toast.error(msg)
    },
  })

  const handleBulkStage = async (sId: number) => {
    if (selectedLeadIds.length === 0) return
    await bulkStageMutation.mutateAsync({ ids: selectedLeadIds, sId })
  }

  const handleBulkAssign = async (aId: number | null) => {
    if (selectedLeadIds.length === 0) return
    await bulkAssignMutation.mutateAsync({ ids: selectedLeadIds, aId })
  }

  const handleExportCsv = () => {
    const leads = leadsData?.data || []
    if (leads.length === 0) {
      toast.info('No leads available to export')
      return
    }

    const headers = ['ID', 'Name', 'Phone', 'Email', 'Company', 'Stage', 'Source', 'Value', 'Created At']
    const rows = leads.map((l) => [
      l.id,
      `"${l.name.replace(/"/g, '""')}"`,
      `"${l.phone}"`,
      `"${l.email || ''}"`,
      `"${(l.company || '').replace(/"/g, '""')}"`,
      `"${l.stage?.name || ''}"`,
      `"${l.source_model?.name || l.source_label || ''}"`,
      l.value || 0,
      `"${l.created_at}"`,
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `leads_export_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Leads CSV exported successfully')
  }

  const stages = metaData?.data.stages || []
  const sources = metaData?.data.sources || []
  const agents = metaData?.data.users || []
  const totalCount = leadsData?.meta?.total || 0

  return (
    <div className="flex flex-col gap-5 w-full pt-1 sm:pt-2">
      {/* Top Bar Summary & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#000000] p-4 md:p-5 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-base md:text-lg font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              Leads Management
            </h1>
            <span className="font-mono text-xs px-2 py-0.5 bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] text-gray-600 dark:text-zinc-400 rounded">
              <NumberFlow value={totalCount} /> Records
            </span>
          </div>
          <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
            Showing {totalCount} total leads assigned across team • Real-time pipeline sync
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-8 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5 mr-1 text-gray-500" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportOpen(true)}
            className="h-8 text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5 mr-1 text-gray-500" />
            Import CSV
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingLead(null)
              setIsFormOpen(true)
            }}
            className="h-8 bg-[#E84606] hover:bg-[#D03B00] text-white text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Filter & Segment Container */}
      <div className="flex flex-col bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        {/* Quick Segment Tabs */}
        <LeadPresetTabs
          currentView={view}
          onViewChange={handleViewChange}
          isAgentOnly={!isAdmin && !isManager}
          counts={{
            all: totalCount,
          }}
        />

        {/* Filter Controls Bar (Horizontal flex) */}
        <div className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center min-w-[260px] max-w-md border border-gray-200 dark:border-[#1A1A1F] rounded-lg bg-[#F9FAFB] dark:bg-black px-3 h-8 gap-2 focus-within:border-[#E84606] transition-colors">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search by lead name, phone, company..."
              className="bg-transparent text-xs text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 focus:outline-none w-full"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Stage Filter */}
            <Select
              containerClassName="w-36"
              className="h-8 text-xs"
              value={stageId !== undefined ? String(stageId) : ''}
              onChange={(e) => updateQueryParam({ stage_id: e.target.value || undefined, page: 1 })}
            >
              <option value="">All Stages</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>

            {/* Source Filter */}
            <Select
              containerClassName="w-36"
              className="h-8 text-xs"
              value={sourceId !== undefined ? String(sourceId) : ''}
              onChange={(e) => updateQueryParam({ source_id: e.target.value || undefined, page: 1 })}
            >
              <option value="">All Sources</option>
              {sources.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.name}
                </option>
              ))}
            </Select>

            {/* Owner Filter (Admins & Managers) */}
            {(isAdmin || isManager) && (
              <Select
                containerClassName="w-36"
                className="h-8 text-xs"
                value={assignedToId !== undefined ? String(assignedToId) : ''}
                onChange={(e) => updateQueryParam({ assigned_to_id: e.target.value || undefined, page: 1 })}
              >
                <option value="">All Owners</option>
                {agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </Select>
            )}

            {/* Reset Filter Button */}
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="iconSm"
                onClick={clearAllFilters}
                className="h-8 w-8 text-gray-400 hover:text-gray-700"
                title="Reset Filters"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Active Selection / Bulk Actions Toolbar */}
        {selectedLeadIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-[#FFF5F0] dark:bg-[#1C0B05] border-t border-[#FDD5C5] dark:border-[#38160B] text-[#E84606] dark:text-[#FF6838] select-none text-xs gap-2">
            <div className="flex items-center gap-3">
              <span className="font-mono font-semibold">
                {selectedLeadIds.length} {selectedLeadIds.length === 1 ? 'lead' : 'leads'} selected
              </span>
              <span className="h-3 w-px bg-orange-200 dark:bg-orange-800" />
              <div className="flex items-center gap-2">
                <Select
                  containerClassName="w-36"
                  className="h-7 text-xs bg-white dark:bg-[#101114]"
                  value={bulkStageId}
                  onChange={(e) => {
                    const val = e.target.value
                    setBulkStageId(val)
                    if (val) handleBulkStage(Number(val))
                  }}
                  disabled={bulkStageMutation.isPending}
                >
                  <option value="">Change Stage...</option>
                  {stages.map((stg) => (
                    <option key={stg.id} value={stg.id}>
                      {stg.name}
                    </option>
                  ))}
                </Select>

                {(isAdmin || isManager) && (
                  <Select
                    containerClassName="w-36"
                    className="h-7 text-xs bg-white dark:bg-[#101114]"
                    value={bulkAgentId}
                    onChange={(e) => {
                      const val = e.target.value
                      setBulkAgentId(val)
                      if (val) handleBulkAssign(val === 'unassigned' ? null : Number(val))
                    }}
                    disabled={bulkAssignMutation.isPending}
                  >
                    <option value="">Assign Owner...</option>
                    <option value="unassigned">— Unassigned —</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name}
                      </option>
                    ))}
                  </Select>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedLeadIds([])}
              className="text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:underline cursor-pointer"
            >
              Deselect all
            </button>
          </div>
        )}
      </div>

      {/* Error notification banner */}
      {isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof Error ? error.message : 'Failed to fetch leads list.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Dense Data Table Container */}
      <div className="w-full bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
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
          onEditLead={(lead) => {
            setEditingLead(lead)
            setIsFormOpen(true)
          }}
          onDeleteLead={(lead) => deleteLeadMutation.mutate(lead.id)}
          canDelete={isAdmin}
        />
      </div>

      {/* Lead Create / Edit Modal Dialog */}
      <LeadFormDialog
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open)
          if (!open) setEditingLead(null)
        }}
        onSubmit={async (data) => {
          if (editingLead) {
            await updateLeadMutation.mutateAsync({ id: editingLead.id, data })
          } else {
            await createLeadMutation.mutateAsync(data)
          }
          setIsFormOpen(false)
          setEditingLead(null)
        }}
        lead={editingLead}
        metaOptions={metaData?.data}
        canAssign={isAdmin || isManager}
      />

      {/* CSV Import Modal Dialog */}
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
