'use client'

import { useEffect, useState } from 'react'

type Props = {
  startedAt?: string | null
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return [d && `${d}d`, (d || h) && `${h}h`, (d || h || m) && `${m}m`, `${sec}s`]
    .filter(Boolean)
    .join(' ')
}

export default function RelationshipTimer({ startedAt }: Props) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!startedAt) return
    const start = Date.parse(startedAt)
    if (Number.isNaN(start)) return
    const tick = () => setElapsed(Date.now() - start)
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [startedAt])

  return (
    <time aria-live="polite" aria-atomic="true" suppressHydrationWarning>
      {startedAt ? fmt(elapsed) : '—'}
    </time>
  )
}
