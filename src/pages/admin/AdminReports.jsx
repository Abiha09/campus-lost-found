import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import StatusBadge from '../../components/StatusBadge'

export default function AdminReports() {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('pending')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    // users!items_user_id_fkey = the reporter (items has 2 foreign keys to users, so the FK name is given)
    let q = supabase
      .from('items')
      .select('item_id, title, description, item_type, location, item_date, status, categories(category_name), users!items_user_id_fkey(name, email)')
      .order('item_id', { ascending: false })
    if (filter) q = q.eq('status', filter)
    const { data, error } = await q
    if (error) setError(error.message)
    else setRows(data)
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  async function review(id, status) {
    const { error } = await supabase.rpc('review_item', { p_item_id: id, p_status: status })
    if (error) setError(error.message)
    else load()
  }

  async function remove(id) {
    if (!confirm('Do you want to permanently delete this report?')) return
    const { error } = await supabase.from('items').delete().eq('item_id', id)
    if (error) setError('Could not delete (this report may have claims): ' + error.message)
    else load()
  }

  return (
    <div className="card">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="font-semibold">Manage Reports</h2>
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="returned">Returned</option>
        </select>
      </div>
      {error && <p className="mb-2 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {rows.length === 0 && <p className="text-sm text-gray-500">No reports found.</p>}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.item_id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={r.item_type} />
              <StatusBadge value={r.status} />
              <span className="font-semibold">{r.title}</span>
              <span className="text-xs text-gray-500">({r.categories?.category_name})</span>
            </div>
            <p className="mt-1 text-sm text-gray-600">{r.description}</p>
            <p className="text-xs text-gray-500">📍 {r.location} · 📅 {r.item_date} · by {r.users?.name} ({r.users?.email})</p>
            <div className="mt-2 flex gap-2">
              {r.status !== 'returned' && r.status !== 'approved' && <button className="btn-green" onClick={() => review(r.item_id, 'approved')}>Approve</button>}
              {r.status !== 'returned' && r.status !== 'rejected' && <button className="btn-light" onClick={() => review(r.item_id, 'rejected')}>Reject</button>}
              <button className="btn-red" onClick={() => remove(r.item_id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
