import { useId } from 'react'

// Illustrative PVC fittings. Dimensions and prices come exclusively from the order.
export function Fitting({ id }: { id: number }) {
  const pipe = [1, 2, 8].includes(id)
  const elbow = id === 3 || id === 4
  const w = pipe ? 51 : elbow ? 22 : id === 7 ? 12 : 32
  const uid = useId()
  const paint = 'url(#p' + uid + ')'
  return (
    <svg className="fitting" aria-hidden="true" viewBox="0 0 64 64">
      <defs>
        <linearGradient id={'p' + uid} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#bd491a" />
          <stop offset=".12" stopColor="#f57932" />
          <stop offset=".27" stopColor="#ffab68" />
          <stop offset=".46" stopColor="#f17936" />
          <stop offset=".85" stopColor="#b84113" />
          <stop offset="1" stopColor="#863211" />
        </linearGradient>
        <linearGradient id={'hole' + uid} x2="0" y2="1">
          <stop stopColor="#542008" />
          <stop offset="1" stopColor="#b44515" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="53" rx="19" ry="3" fill="#854829" opacity=".09" />
      <g
        transform={
          pipe
            ? 'translate(10 45) rotate(-31) scale(1 .8)'
            : elbow
              ? 'translate(14 43) rotate(-25)'
              : id === 7
                ? 'translate(27 34) rotate(-25) scale(1 1.4)'
                : 'translate(16 39) rotate(-24) scale(1 1.18)'
        }
      >
        <ellipse cx={w} rx="4" ry="11" fill="#bd4b1d" />
        <path d={`M0-11H${w}V11H0Z`} fill={paint} />
        {(elbow || id === 5) && (
          <g transform={`translate(${w - 2} 0) rotate(${id === 4 ? -80 : -47})`}>
            <rect x="-8" y="-11" width="30" height="22" rx="6" fill={paint} />
            <rect x="12" y="-12.5" width="12" height="25" rx="2" fill={paint} />
            <ellipse cx="24" rx="3" ry="12.5" fill="#cb5e20" />
          </g>
        )}
        {id === 9 && (
          <g fill="#383c45">
            <rect x="5" y="-19" width="23" height="16" rx="5" />
            <rect x="2" y="-21" width="29" height="5" rx="2" fill="#626771" />
          </g>
        )}
        <rect y="-13" width="11" height="26" rx="2" fill={paint} />
        <rect y="-14" width="4" height="28" rx="1.5" fill={paint} />
        <ellipse rx="6" ry="14" fill="#f48a49" />
        <ellipse rx="4.9" ry="12.3" fill={'url(#hole' + uid + ')'} stroke="#9e380f" strokeWidth="1.2" />
      </g>
    </svg>
  )
}
