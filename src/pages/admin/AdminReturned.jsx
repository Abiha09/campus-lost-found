import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import StatusBadge from '../../components/StatusBadge'

export default function AdminReturned() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('returns')
      .select('return_id, return_date, confirmation_status, claims(claim_id, items(title, item_type), users!claims_claimant_id_fkey(name, email))')
      .order('return_id', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setRows(data)
      })
  }, [])

  return (
    <div className="card overflow-x-auto">
      <h2 className="mb-2 font-semibold">Returned Items ({rows.length})</h2>
      {error && <p className="text-red-600">{error}</p>}
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b"><th className="p-2">Item</th><th>Type</th><th>Returned to</th><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.return_id} className="border-b">
              <td className="p-2">{r.claims?.items?.title}</td>
              <td><StatusBadge value={r.claims?.items?.item_type} /></td>
              <td>{r.claims?.users?.name} ({r.claims?.users?.email})</td>
              <td>{r.return_date}</td>
              <td><StatusBadge value={r.confirmation_status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
