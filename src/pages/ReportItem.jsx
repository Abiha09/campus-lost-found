import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function ReportItem() {
  const { id } = useParams() // if an id is present, this is EDIT mode
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    item_type: 'lost',
    title: '',
    category_id: '',
    description: '',
    location: '',
    item_date: new Date().toISOString().slice(0, 10),
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  useEffect(() => {
    supabase.from('categories').select('*').order('category_name').then(({ data }) => setCategories(data || []))
  }, [])

  useEffect(() => {
    if (!id) return
    supabase
      .from('items')
      .select('*')
      .eq('item_id', id)
      .eq('user_id', profile.user_id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setError('Report not found.')
        else
          setForm({
            item_type: data.item_type,
            title: data.title,
            category_id: data.category_id,
            description: data.description || '',
            location: data.location,
            item_date: data.item_date,
          })
      })
  }, [id, profile.user_id])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const payload = { ...form, category_id: Number(form.category_id) }
    let result
    if (id) {
      // UPDATE: after an edit the report goes back to "pending"
      result = await supabase
        .from('items')
        .update({ ...payload, status: 'pending', reviewed_by: null })
        .eq('item_id', id)
    } else {
      // INSERT: a new report always starts as "pending"
      result = await supabase
        .from('items')
        .insert({ ...payload, user_id: profile.user_id, status: 'pending' })
    }
    setBusy(false)
    if (result.error) setError(result.error.message)
    else navigate('/dashboard')
  }

  return (
    <div className="mx-auto max-w-xl card">
      <h1 className="mb-4 text-2xl font-bold">{id ? 'Edit Report' : 'Report Lost / Found Item'}</h1>
      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <p className="mb-3 rounded bg-yellow-50 p-2 text-sm text-yellow-800">
        ⚠️ Do not write sensitive details such as an ID card number in the description. Give those only as proof in a claim, where only the admin can see them.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="label">Type</label>
          <select className="input" value={form.item_type} onChange={set('item_type')}>
            <option value="lost">I lost something</option>
            <option value="found">I found something</option>
          </select>
        </div>
        <div>
          <label className="label">Title</label>
          <input className="input" required maxLength={100} value={form.title} onChange={set('title')} />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="input" required value={form.category_id} onChange={set('category_id')}>
            <option value="">-- select --</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Description (public)</label>
          <textarea className="input" rows={3} value={form.description} onChange={set('description')} />
        </div>
        <div>
          <label className="label">Campus Location</label>
          <input className="input" required maxLength={100} value={form.location} onChange={set('location')} />
        </div>
        <div>
          <label className="label">Date</label>
          <input className="input" type="date" required value={form.item_date} onChange={set('item_date')} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : id ? 'Update Report' : 'Submit Report'}</button>
      </form>
    </div>
  )
}
