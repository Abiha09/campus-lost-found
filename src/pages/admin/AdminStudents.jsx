import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminStudents() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('users')
      .select('user_id, name, email, role, created_at')
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setRows(data)
      })
  }, [])

  return (
    <div className="card overflow-x-auto">
      <h2 className="mb-2 font-semibold">Registered Students ({rows.length})</h2>
      {error && <p className="text-red-600">{error}</p>}
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b"><th className="p-2">Name</th><th>Email</th><th>Registered</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.user_id} className="border-b">
              <td className="p-2">{r.name}</td>
              <td>{r.email}</td>
              <td>{new Date(r.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
