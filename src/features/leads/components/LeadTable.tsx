import { Link } from 'react-router-dom'
import NumberFlow from '@number-flow/react'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import {
  Copy,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Eye,
  Edit2,
  Trash2,
} from 'lucide-react'
import {
  TableWrapper,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button-variants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Lead, PaginationMeta } from '../types'

interface LeadTableProps {
  leads: Lead[]
  pagination?: PaginationMeta
  isLoading?: boolean
  selectedIds: number[]
  onSelectionChange: (ids: number[]) => void
  onSortChange: (field: string) => void
  currentSort?: string
  onPageChange: (page: number) => void
  onPerPageChange: (perPage: number) => void
  onEditLead: (lead: Lead) => void
  onDeleteLead?: (lead: Lead) => void
  canDelete?: boolean
}

export function LeadTable({
  leads,
  pagination,
  isLoading = false,
  selectedIds,
  onSelectionChange,
  onSortChange,
  currentSort,
  onPageChange,
  onPerPageChange,
  onEditLead,
  onDeleteLead,
  canDelete = false,
}: LeadTableProps) {
  const isAllSelected = leads.length > 0 && leads.every((l) => selectedIds.includes(l.id))
  const isSomeSelected = leads.some((l) => selectedIds.includes(l.id)) && !isAllSelected

  const toggleSelectAll = () => {
    if (isAllSelected) {
      onSelectionChange([])
    } else {
      onSelectionChange(leads.map((l) => l.id))
    }
  }

  const toggleSelectRow = (id: number) => {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  const renderSortIcon = (field: string) => {
    if (currentSort === field) {
      return <ChevronUp className="h-3.5 w-3.5 text-[#E84606] dark:text-[#FF6838]" />
    }
    if (currentSort === `-${field}`) {
      return <ChevronDown className="h-3.5 w-3.5 text-[#E84606] dark:text-[#FF6838]" />
    }
    return <ChevronsUpDown className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100" />
  }

  const columns: ColumnDef<Lead>[] = [
    {
      id: 'select',
      header: () => (
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 dark:border-[#1A1A1F] text-[#E84606] accent-[#E84606] focus:ring-[#E84606] cursor-pointer"
          checked={isAllSelected}
          ref={(input) => {
            if (input) input.indeterminate = isSomeSelected
          }}
          onChange={toggleSelectAll}
          aria-label="Select all leads on current page"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 dark:border-[#1A1A1F] text-[#E84606] accent-[#E84606] focus:ring-[#E84606] cursor-pointer"
          checked={selectedIds.includes(row.original.id)}
          onChange={() => toggleSelectRow(row.original.id)}
          aria-label={`Select lead ${row.original.name}`}
        />
      ),
    },
    {
      accessorKey: 'name',
      header: () => (
        <button
          type="button"
          className="group inline-flex items-center gap-1 font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400 cursor-pointer"
          onClick={() => onSortChange('name')}
        >
          <span>Lead Name & Company</span>
          {renderSortIcon('name')}
        </button>
      ),
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <Link
                to={`/leads/${lead.id}`}
                className="font-medium text-[13px] text-gray-900 dark:text-zinc-100 hover:text-[#E84606] dark:hover:text-[#FF6838] transition-colors"
              >
                {lead.name}
              </Link>
              {lead.is_duplicate && (
                <span
                  className="inline-flex items-center gap-1 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 px-1.5 py-0.2 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                  title={`Duplicate of lead #${lead.duplicate_of_id}`}
                >
                  <Copy className="h-2.5 w-2.5" />
                  Duplicate
                </span>
              )}
            </div>
            {lead.company && (
              <span className="text-[11px] text-gray-400 dark:text-zinc-500 truncate max-w-[200px]">
                {lead.company}
              </span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'phone',
      header: () => (
        <span className="font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Phone
        </span>
      ),
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-gray-900 dark:text-zinc-100">
              {lead.phone}
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: 'source',
      header: () => (
        <span className="font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Source
        </span>
      ),
      cell: ({ row }) => {
        const sourceName = row.original.source_model?.name || row.original.source_label || 'Direct'
        return (
          <span className="text-[11px] text-gray-600 dark:text-zinc-400 bg-gray-100 dark:bg-[#101114] px-2 py-0.5 rounded border border-gray-200/60 dark:border-[#1A1A1F]">
            {sourceName}
          </span>
        )
      },
    },
    {
      accessorKey: 'stage_id',
      header: () => (
        <button
          type="button"
          className="group inline-flex items-center gap-1 font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400 cursor-pointer"
          onClick={() => onSortChange('stage_id')}
        >
          <span>Status Tag</span>
          {renderSortIcon('stage_id')}
        </button>
      ),
      cell: ({ row }) => {
        const stage = row.original.stage
        if (!stage) {
          return <Badge variant="outline">Unassigned</Badge>
        }
        const isWon = stage.type === 'won' || stage.name.toLowerCase().includes('won')
        if (isWon) {
          return (
            <span className="inline-flex items-center h-5 px-2 bg-[#FFF5F0] dark:bg-[#1C0B05] border border-[#FDD5C5] dark:border-[#38160B] text-[#E84606] dark:text-[#FF6838] font-mono text-[11px] font-semibold rounded-full">
              {stage.name}
            </span>
          )
        }
        return (
          <span
            className="inline-flex items-center h-5 px-2 font-mono text-[11px] font-medium rounded-full border"
            style={{
              backgroundColor: `${stage.color || '#6B7280'}12`,
              color: stage.color || '#374151',
              borderColor: `${stage.color || '#6B7280'}30`,
            }}
          >
            {stage.name}
          </span>
        )
      },
    },
    {
      accessorKey: 'assigned_to',
      header: () => (
        <span className="font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Owner
        </span>
      ),
      cell: ({ row }) => {
        const assigned = row.original.assigned_to
        if (!assigned) {
          return <span className="text-xs text-gray-400 dark:text-zinc-500 italic">Unassigned</span>
        }
        const initials = assigned.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
        return (
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-5 rounded bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] flex items-center justify-center font-mono text-[10px] text-gray-600 dark:text-zinc-300">
              {initials}
            </span>
            <span className="text-xs text-gray-900 dark:text-zinc-100">{assigned.name}</span>
          </div>
        )
      },
    },
    {
      accessorKey: 'value',
      header: () => (
        <button
          type="button"
          className="group inline-flex items-center gap-1 font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400 cursor-pointer"
          onClick={() => onSortChange('value')}
        >
          <span>Deal Value</span>
          {renderSortIcon('value')}
        </button>
      ),
      cell: ({ row }) => {
        const val = row.original.value
        return (
          <span className="font-mono text-xs font-semibold text-gray-900 dark:text-zinc-100">
            {val !== null ? (
              <NumberFlow
                value={val}
                format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
              />
            ) : (
              '—'
            )}
          </span>
        )
      },
    },
    {
      accessorKey: 'created_at',
      header: () => (
        <button
          type="button"
          className="group inline-flex items-center gap-1 font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-zinc-400 cursor-pointer"
          onClick={() => onSortChange('created_at')}
        >
          <span>Last Contacted</span>
          {renderSortIcon('created_at')}
        </button>
      ),
      cell: ({ row }) => {
        const dateStr = row.original.last_called_at || row.original.created_at
        const date = new Date(dateStr)
        return (
          <span className="font-mono text-xs text-gray-500 dark:text-zinc-400 whitespace-nowrap">
            {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              to={`/leads/${lead.id}`}
              title="View Details"
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'xs' }),
                'h-6 w-6 p-0 text-gray-400 hover:text-gray-900 dark:hover:text-zinc-100',
              )}
            >
              <Eye className="h-3.5 w-3.5" />
            </Link>
            <Button
              variant="ghost"
              size="xs"
              className="h-6 w-6 p-0 text-gray-400 hover:text-gray-900 dark:hover:text-zinc-100"
              onClick={() => onEditLead(lead)}
              title="Edit Lead"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
            {canDelete && onDeleteLead && (
              <Button
                variant="ghost"
                size="xs"
                className="h-6 w-6 p-0 text-gray-400 hover:text-red-600"
                onClick={() => onDeleteLead(lead)}
                title="Delete Lead"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data: leads,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="space-y-3">
      <TableWrapper label="Sales leads table">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="h-8 bg-gray-50/80 dark:bg-[#000000] border-b border-[#E5E7EB] dark:border-[#1A1A1F]">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-48 text-center">
                  <Spinner size="lg" label="Loading leads..." className="mx-auto" />
                </TableCell>
              </TableRow>
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-zinc-400">
                    <p className="text-sm font-semibold">No leads found</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm">
                      There are no leads matching your current view or filter criteria. Create a new lead or import from CSV.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => {
                const isSelected = selectedIds.includes(row.original.id)
                return (
                  <TableRow
                    key={row.id}
                    className={cn(
                      'h-10 transition-colors border-b border-[#E5E7EB] dark:border-[#1A1A1F]',
                      isSelected
                        ? 'bg-[#FFF5F0]/60 dark:bg-[#1C0B05]/60'
                        : 'hover:bg-gray-50/80 dark:hover:bg-[#0D0E12]',
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-2 text-xs">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableWrapper>

      {/* Pagination Footer */}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-2 pt-2 text-xs text-gray-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="font-mono text-gray-900 dark:text-zinc-100">
                {(pagination.current_page - 1) * pagination.per_page + 1}
              </strong>{' '}
              to{' '}
              <strong className="font-mono text-gray-900 dark:text-zinc-100">
                {Math.min(pagination.current_page * pagination.per_page, pagination.total)}
              </strong>{' '}
              of{' '}
              <strong className="font-mono text-gray-900 dark:text-zinc-100">
                {pagination.total}
              </strong>{' '}
              leads
            </span>
            <span className="text-gray-300 dark:text-zinc-700">|</span>
            <select
              className="bg-transparent text-xs font-mono border border-gray-200 dark:border-[#1A1A1F] rounded px-1.5 py-0.5"
              value={pagination.per_page}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
            >
              <option value="15">15 / page</option>
              <option value="25">25 / page</option>
              <option value="50">50 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              disabled={pagination.current_page <= 1}
              onClick={() => onPageChange(pagination.current_page - 1)}
            >
              Previous
            </Button>
            <span className="font-mono px-2 py-0.5 rounded bg-gray-100 dark:bg-[#101114] text-[11px]">
              {pagination.current_page} / {pagination.last_page}
            </span>
            <Button
              variant="outline"
              size="xs"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => onPageChange(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
