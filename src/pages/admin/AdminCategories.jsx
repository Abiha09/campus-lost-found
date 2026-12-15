import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminCategories() {
  const [rows, setRows] = useState([])
  const [name, setName] = useState('')
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('categories').select('*').order('category_name')
    if (error) setError(error.message)
    else setRows(data)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function add(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('categories').insert({ category_name: name.trim() })
    if (error) setError(error.message)
    else {
      setName('')
      load()
    }
  }

  async function save(id) {
    setError('')
    const { error } = await supabase.from('categories').update({ category_name: editName.trim() }).eq('category_id', id)
    if (error) setError(error.message)
    else {
      setEditId(null)
      load()
    }
  }

  async function remove(id) {
    if (!confirm('Do you want to delete this category?')) return
    setError('')
    const { error } = await supabase.from('categories').delete().eq('category_id', id)
    if (error) setError('Could not delete (this category has items): ' + error.message)
    else load()
  }

  return (
    <div className="card max-w-xl">
      <h2 className="mb-3 font-semibold">Manage Categories</h2>
      {error && <p className="mb-2 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input className="input" required maxLength={50} placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary">Add</button>
      </form>
      <ul className="space-y-2">
        {rows.map((c) => (
          <li key={c.category_id} className="flex items-center gap-2 border-b pb-2">
            {editId === c.category_id ? (
              <>
                <input className="input" value={editName} onChange={(e) => setEditName(e.target.value)} />
                <button className="btn-green" onClick={() => save(c.category_id)}>Save</button>
                <button className="btn-light" onClick={() => setEditId(null)}>Cancel</button>
              </>
            ) : (
              <>
                <span className="flex-1">{c.category_name}</span>
                <button className="btn-light" onClick={() => { setEditId(c.category_id); setEditName(c.category_name) }}>Edit</button>
                <button className="btn-red" onClick={() => remove(c.category_id)}>Delete</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
