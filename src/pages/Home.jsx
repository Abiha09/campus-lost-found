import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'

export default function Home() {
  const { profile } = useAuth()
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [type, setType] = useState('')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('categories').select('*').order('category_name').then(({ data }) => setCategories(data || []))
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      // QUERY: only approved reports, with filters
      let q = supabase
        .from('items')
        .select('item_id, user_id, title, description, item_type, location, item_date, categories(category_name)')
        .eq('status', 'approved')
        .order('item_id', { ascending: false })
      if (type) q = q.eq('item_type', type)
      if (category) q = q.eq('category_id', category)
      if (search) q = q.ilike('title', `%${search}%`)
      const { data, error } = await q
      if (error) setError(error.message)
      else setItems(data)
      setLoading(false)
    }
    load()
  }, [type, category, search])

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Lost &amp; Found Items</h1>

      <div className="card mb-4 grid gap-3 md:grid-cols-3">
        <input className="input" placeholder="Search by title..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All (Lost + Found)</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
          ))}
        </select>
      </div>

      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-gray-600">No approved items found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.item_id} className="card">
              <div className="mb-2 flex items-center justify-between">
                <StatusBadge value={it.item_type} />
                <span className="text-xs text-gray-500">{it.categories?.category_name}</span>
              </div>
              <h2 className="font-semibold">{it.title}</h2>
              <p className="mt-1 text-sm text-gray-600">{it.description}</p>
              <p className="mt-2 text-xs text-gray-500">📍 {it.location} &nbsp; 📅 {it.item_date}</p>
              {profile?.role === 'student' && it.user_id !== profile.user_id && (
                <Link to={`/claim/${it.item_id}`} className="btn-primary mt-3 w-full">
                  {it.item_type === 'found' ? 'This is mine - Claim' : 'I found this / Claim'}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
