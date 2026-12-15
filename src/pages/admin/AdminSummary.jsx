import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminSummary() {
  const [s, setS] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // calls the SQL function admin_summary() defined in schema.sql
    supabase.rpc('admin_summary').then(({ data, error }) => {
      if (error) setError(error.message)
      else setS(data[0])
    })
  }, [])

  if (error) return <p className="text-red-600">{error}</p>
  if (!s) return <p>Loading...</p>

  const cards = [
    ['Total Lost', s.total_lost, 'bg-orange-500'],
    ['Total Found', s.total_found, 'bg-teal-500'],
    ['Pending Reports', s.total_pending, 'bg-yellow-500'],
    ['Returned Items', s.total_returned, 'bg-blue-500'],
  ]
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(([label, value, color]) => (
        <div key={label} className={`rounded-xl p-5 text-white shadow ${color}`}>
          <p className="text-sm opacity-90">{label}</p>
          <p className="text-3xl font-bold">{value}</p>
        </div>
      ))}
    </div>
  )
}
