import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'

export default function Dashboard() {
  const { profile } = useAuth()
  const [items, setItems] = useState([])
  const [claims, setClaims] = useState([])
  const [notes, setNotes] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const uid = profile.user_id
    const [i, c, n] = await Promise.all([
      // my reports
      supabase
        .from('items')
        .select('item_id, title, item_type, status, item_date, categories(category_name)')
        .eq('user_id', uid)
        .order('item_id', { ascending: false }),
      // my claims
      supabase
        .from('claims')
        .select('claim_id, status, admin_remarks, claim_date, items(title, item_type)')
        .eq('claimant_id', uid)
        .order('claim_id', { ascending: false }),
      // my notifications
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false }),
    ])
    setItems(i.data || [])
    setClaims(c.data || [])
    setNotes(n.data || [])
    setError(i.error?.message || c.error?.message || n.error?.message || '')
  }, [profile.user_id])

  useEffect(() => {
    load()
  }, [load])

  async function deleteItem(id) {
    if (!confirm('Do you want to delete this report?')) return
    const { error } = await supabase.from('items').delete().eq('item_id', id)
    if (error) setError('Could not delete (this report may have claims): ' + error.message)
    else load()
  }

  async function markAllRead() {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.user_id).eq('is_read', false)
    load()
  }

  const unread = notes.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Dashboard</h1>
      {error && <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Notifications ({unread} new)</h2>
          {unread > 0 && <button className="btn-light" onClick={markAllRead}>Mark all read</button>}
        </div>
        {notes.length === 0 ? (
          <p className="text-sm text-gray-500">No notifications.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {notes.map((n) => (
              <li key={n.notification_id} className={n.is_read ? 'text-gray-500' : 'font-medium'}>
                {!n.is_read && '🔔 '}{n.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">My Reports</h2>
          <Link to="/report" className="btn-primary">+ New Report</Link>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500">You have not submitted any reports yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b"><th className="p-2">Title</th><th>Type</th><th>Category</th><th>Date</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.item_id} className="border-b">
                    <td className="p-2">{it.title}</td>
                    <td><StatusBadge value={it.item_type} /></td>
                    <td>{it.categories?.category_name}</td>
                    <td>{it.item_date}</td>
                    <td><StatusBadge value={it.status} /></td>
                    <td className="space-x-2 whitespace-nowrap">
                      {it.status !== 'returned' && (
                        <>
                          <Link className="text-indigo-600 underline" to={`/report/${it.item_id}/edit`}>Edit</Link>
                          <button className="text-red-600 underline" onClick={() => deleteItem(it.item_id)}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2 font-semibold">My Claims</h2>
        {claims.length === 0 ? (
          <p className="text-sm text-gray-500">You have not submitted any claims yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b"><th className="p-2">Item</th><th>Date</th><th>Status</th><th>Admin remarks</th></tr></thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.claim_id} className="border-b">
                    <td className="p-2">{c.items?.title}</td>
                    <td>{c.claim_date}</td>
                    <td><StatusBadge value={c.status} /></td>
                    <td>{c.admin_remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
