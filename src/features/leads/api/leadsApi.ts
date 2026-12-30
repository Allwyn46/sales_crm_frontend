import { api } from '@/lib/api'
import type {
  Lead,
  LeadFilters,
  PaginatedResponse,
  MetaOptions,
  LeadNote,
  CsvImport,
} from '../types'
import type { LeadFormData } from '../leadSchemas'

export const leadsApi = {
  /**
   * Fetch paginated list of leads with Spatie query builder filters
   */
  async getLeads(filters: LeadFilters = {}): Promise<PaginatedResponse<Lead>> {
    const params: Record<string, string | number | boolean> = {}

    if (filters.search) {
      params['filter[search]'] = filters.search
    }
    if (filters.stage_id) {
      params['filter[stage_id]'] = filters.stage_id
    }
    if (filters.source_id) {
      params['filter[source_id]'] = filters.source_id
    }
    if (filters.tag) {
      params['filter[tag]'] = filters.tag
    }
    if (filters.assigned_to_id) {
      params['filter[assigned_to_id]'] = filters.assigned_to_id
    }
    if (filters.unassigned) {
      params['filter[unassigned]'] = '1'
    }
    if (filters.is_duplicate !== undefined) {
      params['filter[is_duplicate]'] = filters.is_duplicate ? '1' : '0'
    }

    if (filters.sort) {
      params.sort = filters.sort
    }
    if (filters.page) {
      params.page = filters.page
    }
    if (filters.per_page) {
      params.per_page = filters.per_page
    }

    const response = await api.get<PaginatedResponse<Lead>>('/leads', { params })
    return response.data
  },

  /**
   * Fetch single lead with loaded relations
   */
  async getLead(id: number): Promise<{ data: Lead }> {
    const response = await api.get<{ data: Lead }>(`/leads/${id}`)
    return response.data
  },

  /**
   * Create a new lead
   */
  async createLead(data: LeadFormData): Promise<{ data: Lead }> {
    const response = await api.post<{ data: Lead }>('/leads', data)
    return response.data
  },

  /**
   * Update an existing lead
   */
  async updateLead(
    id: number,
    data: Partial<LeadFormData> & { lost_reason?: string | null },
  ): Promise<{ data: Lead }> {
    const response = await api.put<{ data: Lead }>(`/leads/${id}`, data)
    return response.data
  },

  /**
   * Delete a lead (soft delete)
   */
  async deleteLead(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/leads/${id}`)
    return response.data
  },

  /**
   * Bulk update stage for multiple leads
   */
  async bulkUpdateStage(
    leadIds: number[],
    stageId: number,
  ): Promise<{ message: string; updated_count: number }> {
    const response = await api.post<{ message: string; updated_count: number }>(
      '/leads/bulk-stage',
      {
        lead_ids: leadIds,
        stage_id: stageId,
      },
    )
    return response.data
  },

  /**
   * Bulk assign leads to an agent (Managers & Admins)
   */
  async bulkAssignLeads(
    leadIds: number[],
    assignedToId: number | null,
  ): Promise<{ message: string; updated_count: number }> {
    const response = await api.post<{ message: string; updated_count: number }>(
      '/leads/bulk-assign',
      {
        lead_ids: leadIds,
        assigned_to_id: assignedToId,
      },
    )
    return response.data
  },

  /**
   * Fetch metadata options (stages, sources, tags, agents)
   */
  async getMetaOptions(): Promise<{ data: MetaOptions }> {
    const response = await api.get<{ data: MetaOptions }>('/meta/options')
    return response.data
  },

  /**
   * Fetch lead notes
   */
  async getLeadNotes(leadId: number): Promise<{ data: LeadNote[] }> {
    const response = await api.get<{ data: LeadNote[] }>(`/leads/${leadId}/notes`)
    return response.data
  },

  /**
   * Add a note to a lead
   */
  async addLeadNote(leadId: number, content: string): Promise<{ data: LeadNote }> {
    const response = await api.post<{ data: LeadNote }>(`/leads/${leadId}/notes`, {
      content,
    })
    return response.data
  },

  /**
   * Upload CSV file for bulk lead ingestion
   */
  async importCsv(formData: FormData): Promise<{ data: CsvImport }> {
    const response = await api.post<{ data: CsvImport }>('/leads/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  /**
   * Get CSV import status and error log
   */
  async getCsvImport(id: number): Promise<{ data: CsvImport }> {
    const response = await api.get<{ data: CsvImport }>(`/leads/imports/${id}`)
    return response.data
  },
}
