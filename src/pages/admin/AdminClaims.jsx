import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import StatusBadge from '../../components/StatusBadge'

export default function AdminClaims() {
  const [rows, setRows] = useState([])
  const [urls, setUrls] = useState({}) // storage path -> signed url
  const [remarks, setRemarks] = useState({})
  const [filter, setFilter] = useState('pending')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    // users!claims_claimant_id_fkey = the student who made the claim
    let q = supabase
      .from('claims')
      .select(`claim_id, status, proof_description, claim_date, admin_remarks,
               items(title, item_type, location),
               users!claims_claimant_id_fkey(name, email),
               claim_images(image_id, image_url),
               returns(return_id)`)
      .order('claim_id', { ascending: false })
    if (filter) q = q.eq('status', filter)
    const { data, error } = await q
    if (error) {
      setError(error.message)
      return
    }
    setRows(data)

    // temporary (1 hour) signed URLs for pictures in the private bucket
    const paths = data.flatMap((c) => c.claim_images.map((im) => im.image_url))
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('claim-proofs').createSignedUrls(paths, 3600)
      const map = {}
      signed?.forEach((s) => { if (s.signedUrl) map[s.path] = s.signedUrl })
      setUrls(map)
    }
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  async function decide(id, status) {
    setError('')
    const { error } = await supabase.rpc('decide_claim', {
      p_claim_id: id,
      p_status: status,
      p_remarks: remarks[id] || null,
    })
    if (error) setError(error.message)
    else load()
  }

  async function recordReturn(id) {
    setError('')
    const { error } = await supabase.rpc('record_return', { p_claim_id: id })
    if (error) setError(error.message)
    else load()
  }

  const hasReturn = (c) => (Array.isArray(c.returns) ? c.returns.length > 0 : !!c.returns)

  return (
    <div className="card">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="font-semibold">Verify Claims</h2>
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      {error && <p className="mb-2 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {rows.length === 0 && <p className="text-sm text-gray-500">No claims found.</p>}
      <div className="space-y-4">
        {rows.map((c) => (
          <div key={c.claim_id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={c.status} />
              <span className="font-semibold">{c.items?.title}</span>
              <span className="text-xs text-gray-500">({c.items?.item_type} @ {c.items?.location})</span>
            </div>
            <p className="text-xs text-gray-500">Claimant: {c.users?.name} ({c.users?.email}) · {c.claim_date}</p>
            <p className="mt-2 rounded bg-gray-50 p-2 text-sm"><b>Proof:</b> {c.proof_description}</p>

            {c.claim_images.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {c.claim_images.map((im) => (
                  urls[im.image_url] ? (
                    <a key={im.image_id} href={urls[im.image_url]} target="_blank" rel="noreferrer">
                      <img src={urls[im.image_url]} alt="proof" className="h-24 w-24 rounded object-cover" />
                    </a>
                  ) : null
                ))}
              </div>
            )}

            {c.status === 'pending' && (
              <div className="mt-3 space-y-2">
                <input
                  className="input"
                  placeholder="Remarks (optional)"
                  value={remarks[c.claim_id] || ''}
                  onChange={(e) => setRemarks({ ...remarks, [c.claim_id]: e.target.value })}
                />
                <div className="flex gap-2">
                  <button className="btn-green" onClick={() => decide(c.claim_id, 'approved')}>Approve</button>
                  <button className="btn-red" onClick={() => decide(c.claim_id, 'rejected')}>Reject</button>
                </div>
              </div>
            )}

            {c.status !== 'pending' && c.admin_remarks && (
              <p className="mt-2 text-sm text-gray-600">Remarks: {c.admin_remarks}</p>
            )}

            {c.status === 'approved' && !hasReturn(c) && (
              <button className="btn-primary mt-3" onClick={() => recordReturn(c.claim_id)}>
                Record Return (item handed over)
              </button>
            )}
            {hasReturn(c) && <p className="mt-2 text-sm font-medium text-blue-700">✔ Item returned</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
