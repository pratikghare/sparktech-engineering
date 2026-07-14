import { useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { auditLogsColumns, type AuditLogRecord } from '@/config/columns/auditLogsColumns'
import { FormSelect } from '@/components/formSheet'
import { useServerTable } from '@/hooks/useServerTable'
import { AUDIT_LOGS, AUDIT_ENTITIES } from '@/graphql/documents'

const ACTIONS = ['CREATE', 'UPDATE', 'DELETE']

export default function AuditLogs() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const [entityFilter, setEntityFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  const { data, loading } = useQuery<{ auditLogs: { items: AuditLogRecord[]; pageInfo: PageInfo } }>(AUDIT_LOGS, {
    variables: { ...variables, entity: entityFilter || undefined, action: actionFilter || undefined },
    notifyOnNetworkStatusChange: true,
  })
  const { data: entitiesData } = useQuery<{ auditEntities: string[] }>(AUDIT_ENTITIES)

  const tableData: AuditLogRecord[] = data?.auditLogs.items ?? []
  const pageInfo = data?.auditLogs.pageInfo

  return (
    <DataTable
      data={tableData}
      columns={auditLogsColumns}
      searchable
      dateKey="createdAt"
      pageInfo={pageInfo}
      {...tableProps}
      isLoading={loading}
      toolbar={
        <>
          <div className="w-36">
            <FormSelect value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
              <option value="">All entities</option>
              {(entitiesData?.auditEntities ?? []).map(e => (
                <option key={e} value={e}>{e}</option>
              ))}
            </FormSelect>
          </div>
          <div className="w-32">
            <FormSelect value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="">All actions</option>
              {ACTIONS.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </FormSelect>
          </div>
        </>
      }
    />
  )
}
