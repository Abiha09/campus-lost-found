import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function ClaimItem() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [proof, setProof] = useState('')
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('items')
      .select('item_id, title, description, item_type, location, item_date')
      .eq('item_id', id)
      .eq('status', 'approved')
      .single()
      .then(({ data }) => setItem(data))
  }, [id])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    // 1) insert the claim row
    const { data: claim, error: claimErr } = await supabase
      .from('claims')
      .insert({ item_id: Number(id), claimant_id: profile.user_id, proof_description: proof })
      .select('claim_id')
      .single()

    if (claimErr) {
      setBusy(false)
      setError(claimErr.code === '23505' ? 'You have already submitted a claim for this item.' : claimErr.message)
      return
    }

    // 2) optional proof pictures -> private bucket + claim_images rows
    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `${profile.user_id}/${claim.claim_id}/${Date.now()}-${safeName}`
      const { error: upErr } = await supabase.storage.from('claim-proofs').upload(path, file)
      if (upErr) {
        setError('Claim saved, but one picture could not be uploaded: ' + upErr.message)
        continue
      }
      await supabase
        .from('claim_images')
        .insert({ claim_id: claim.claim_id, uploaded_by: profile.user_id, image_url: path })
    }

    setBusy(false)
    navigate('/dashboard')
  }

  if (!item) return <p>Loading... (or this item is not available)</p>

  return (
    <div className="mx-auto max-w-xl card">
      <h1 className="mb-2 text-2xl font-bold">Claim: {item.title}</h1>
      <p className="mb-1 text-sm text-gray-600">{item.description}</p>
      <p className="mb-4 text-xs text-gray-500">📍 {item.location} &nbsp; 📅 {item.item_date}</p>
      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="label">Proof of ownership (only the admin can see this)</label>
          <textarea
            className="input"
            rows={4}
            required
            placeholder="Private details of the item, ID number, what was inside the wallet, etc."
            value={proof}
            onChange={(e) => setProof(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Proof pictures (optional)</label>
          <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files])} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting...' : 'Submit Claim'}</button>
      </form>
    </div>
  )
}
