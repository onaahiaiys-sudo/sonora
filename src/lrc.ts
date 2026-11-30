export type LrcLine = { t: number; text: string }

export function parseLrc(src: string): LrcLine[] {
  const out: LrcLine[] = []
  for (const raw of src.split('\n')) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
    if (!stamps.length) continue
    const text = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const m of stamps) out.push({ t: parseInt(m[1]) * 60 + parseFloat(m[2]), text })
  }
  return out.sort((a, b) => a.t - b.t)
}

export function activeLine(lines: LrcLine[], pos: number): number {
  let lo = 0, hi = lines.length - 1, ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].t <= pos + 0.15) { ans = mid; lo = mid + 1 } else hi = mid - 1
  }
  return ans
}
