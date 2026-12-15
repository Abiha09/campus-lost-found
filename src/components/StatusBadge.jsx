const colors = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  returned: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-blue-100 text-blue-800',
  lost: 'bg-orange-100 text-orange-800',
  found: 'bg-teal-100 text-teal-800',
}

export default function StatusBadge({ value }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${colors[value] || 'bg-gray-100'}`}>
      {value}
    </span>
  )
}
