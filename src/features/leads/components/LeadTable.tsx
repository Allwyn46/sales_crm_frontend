import { Link } from 'react-router-dom'
import NumberFlow from '@number-flow/react'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import {
  Phone,
  Mail,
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
      return <ChevronUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    }
    if (currentSort === `-${field}`) {
      return <ChevronDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    }
    return <ChevronsUpDown className="h-3 w-3 text-zinc-400 opacity-0 group-hover:opacity-100" />
  }

  const columns: ColumnDef<Lead>[] = [
      {
        id: 'select',
        header: () => (
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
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
            className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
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
            className="group inline-flex items-center gap-1 font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            onClick={() => onSortChange('name')}
          >
            <span>Lead Name & Company</span>
            {renderSortIcon('name')}
          </button>
        ),
        cell: ({ row }) => {
          const lead = row.original
          return (
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <Link
                  to={`/leads/${lead.id}`}
                  className="font-medium text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                >
                  {lead.name}
                </Link>
                {lead.is_duplicate && (
                  <span
                    className="inline-flex items-center gap-1 rounded bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300"
                    title={`Duplicate of lead #${lead.duplicate_of_id}`}
                  >
                    <Copy className="h-2.5 w-2.5" />
                    Duplicate
                  </span>
                )}
              </div>
              {lead.company && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">{lead.company}</span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'phone',
        header: () => (
          <span className="font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Contact
          </span>
        ),
        cell: ({ row }) => {
          const lead = row.original
          return (
            <div className="flex flex-col gap-0.5 text-xs">
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-1.5 font-medium text-blue-600 dark:text-blue-400 hover:underline"
                title="Click to call"
              >
                <Phone className="h-3 w-3" />
                <span>{lead.phone}</span>
              </a>
              {lead.email && (
                <a
                  href={`mailto:${lead.email}`}
                  className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 hover:underline"
                >
                  <Mail className="h-3 w-3" />
                  <span className="truncate max-w-[140px]">{lead.email}</span>
                </a>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'stage_id',
        header: () => (
          <button
            type="button"
            className="group inline-flex items-center gap-1 font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            onClick={() => onSortChange('stage_id')}
          >
            <span>Stage</span>
            {renderSortIcon('stage_id')}
          </button>
        ),
        cell: ({ row }) => {
          const stage = row.original.stage
          if (!stage) {
            return <Badge variant="outline">Unset</Badge>
          }
          return (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: `${stage.color}15`,
                color: stage.color,
                border: `1px solid ${stage.color}35`,
              }}
            >
              {stage.name}
            </span>
          )
        },
      },
      {
        accessorKey: 'source',
        header: () => (
          <span className="font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Source
          </span>
        ),
        cell: ({ row }) => {
          const sourceName = row.original.source_model?.name || row.original.source_label || 'Direct'
          return (
            <span className="text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
              {sourceName}
            </span>
          )
        },
      },
      {
        accessorKey: 'value',
        header: () => (
          <button
            type="button"
            className="group inline-flex items-center gap-1 font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            onClick={() => onSortChange('value')}
          >
            <span>Deal Value</span>
            {renderSortIcon('value')}
          </button>
        ),
        cell: ({ row }) => {
          const val = row.original.value
          return (
            <span className="font-medium text-xs text-zinc-900 dark:text-zinc-100 font-mono">
              {val !== null ? (
                <NumberFlow
                  value={val}
                  format={{ style: 'currency', currency: 'USD' }}
                />
              ) : (
                '—'
              )}
            </span>
          )
        },
      },
      {
        accessorKey: 'assigned_to',
        header: () => (
          <span className="font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Assigned Agent
          </span>
        ),
        cell: ({ row }) => {
          const assigned = row.original.assigned_to
          if (!assigned) {
            return (
              <span className="text-xs text-zinc-400 italic">Unassigned</span>
            )
          }
          return (
            <div className="flex items-center gap-1.5">
              <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[10px] font-semibold flex items-center justify-center">
                {assigned.name.charAt(0)}
              </div>
              <span className="text-xs text-zinc-700 dark:text-zinc-300">{assigned.name}</span>
            </div>
          )
        },
      },
      {
        accessorKey: 'created_at',
        header: () => (
          <button
            type="button"
            className="group inline-flex items-center gap-1 font-semibold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            onClick={() => onSortChange('created_at')}
          >
            <span>Created</span>
            {renderSortIcon('created_at')}
          </button>
        ),
        cell: ({ row }) => {
          const date = new Date(row.original.created_at)
          return (
            <span className="text-xs text-zinc-500 whitespace-nowrap">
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
                  buttonVariants({ variant: 'ghost', size: 'sm' }),
                  'h-8 w-8 p-0 text-zinc-500 hover:text-blue-600',
                )}
              >
                <Eye className="h-4 w-4" />
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                onClick={() => onEditLead(lead)}
                title="Edit Lead"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </Button>
              {canDelete && onDeleteLead && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-zinc-500 hover:text-red-600"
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
    <div className="space-y-4">
      <TableWrapper label="Sales leads table">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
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
                  <div className="flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400">
                    <p className="text-base font-semibold">No leads found</p>
                    <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                      There are no leads matching your current view or filter criteria. Create a new lead or import from CSV.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={selectedIds.includes(row.original.id) ? 'selected' : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableWrapper>

      {/* Pagination Bar */}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {pagination.from || 0}
              </strong>{' '}
              to{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {pagination.to || 0}
              </strong>{' '}
              of{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {pagination.total}
              </strong>{' '}
              leads
            </span>
            <div className="flex items-center gap-1 ml-4">
              <span>Per page:</span>
              <select
                className="h-7 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1 text-xs"
                value={pagination.per_page}
                onChange={(e) => onPerPageChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={pagination.current_page <= 1 || isLoading}
              onClick={() => onPageChange(pagination.current_page - 1)}
            >
              Previous
            </Button>
            <span className="px-2">
              Page {pagination.current_page} of {pagination.last_page}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={pagination.current_page >= pagination.last_page || isLoading}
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
