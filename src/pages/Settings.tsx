import { useState } from 'react'
import { api } from '../api'
import { useStore, ACCENTS, RATES } from '../store'

const KEYS: [string, string][] = [
  ['Espaço', 'Tocar / pausar'], ['N / P', 'Próxima / anterior'], ['← →', 'Voltar / avançar 5 s'],
  ['↑ ↓', 'Volume'], ['M', 'Mudo'], ['L', 'Curtir'], ['S', 'Aleatório'], ['R', 'Repetir'], ['Q', 'Abrir a fila'],
]

export function Settings() {
  const connected = useStore((s) => s.connected)
  const crossfade = useStore((s) => s.crossfade)
  const rate = useStore((s) => s.rate)
  const accent = useStore((s) => s.accent)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const run = async (fn: () => Promise<{ connected: boolean }>) => {
    setBusy(true); setErr('')
    try { useStore.getState().setConnected((await fn()).connected) }
    catch (e: any) { setErr(e.message) }
    finally { setBusy(false) }
  }
  const box = 'rounded-lg bg-white/5 p-4'

  return (
    <div className="max-w-2xl p-6 pb-12">
      <h1 className="mb-6 text-2xl font-bold">Ajustes</h1>

      <h2 className="mb-3 text-lg font-semibold">Conexões</h2>
      <div className={box + ' mb-3 flex items-center justify-between'}>
        <div>
          <div className="font-medium">YouTube Music</div>
          <div className="text-sm text-white/50">{connected ? 'Conectado. Playlists, recomendações e curtidas sincronizadas.' : 'Entre com sua conta Google para usar suas playlists e recomendações.'}</div>
        </div>
        {connected
          ? <button disabled={busy} onClick={() => run(api.logout)} className="rounded-full bg-white/10 px-4 py-2 text-sm">Desconectar</button>
          : <button disabled={busy} onClick={() => run(api.login)} className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">{busy ? 'Aguardando…' : 'Conectar'}</button>}
      </div>
      <div className={box + ' mb-8 flex items-center justify-between opacity-60'}>
        <div>
          <div className="font-medium">Spotify</div>
          <div className="text-sm text-white/50">Em breve. Depende de conta Premium e das regras atuais da API do Spotify.</div>
        </div>
        <button disabled className="rounded-full bg-white/10 px-4 py-2 text-sm">Em breve</button>
      </div>
      {err && <div className="mb-6 text-sm text-red-300">Erro: {err}</div>}

      <h2 className="mb-3 text-lg font-semibold">Reprodução</h2>
      <div className={box + ' mb-3'}>
        <div className="mb-1 flex justify-between text-sm">
          <span className="font-medium">Crossfade</span>
          <span className="text-white/60">{crossfade === 0 ? 'Desligado' : crossfade + ' s'}</span>
        </div>
        <input type="range" min={0} max={12} step={1} value={crossfade}
          onChange={(e) => useStore.getState().setCrossfade(Number(e.target.value))} className="w-full" />
      </div>
      <div className={box + ' mb-8'}>
        <div className="mb-2 text-sm font-medium">Velocidade</div>
        <div className="flex flex-wrap gap-2">
          {RATES.map((r) => (
            <button key={r} onClick={() => useStore.getState().setRate(r)}
              className={'rounded-full px-4 py-1.5 text-sm ' + (r === rate ? 'bg-white text-black' : 'bg-white/10')}>{r === 1 ? 'Normal' : r + 'x'}</button>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/40">
          A qualidade de áudio e vídeo é escolhida pelo YouTube. O Sonora pede a maior disponível, mas assinar o YouTube Premium faz diferença.
        </p>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Aparência</h2>
      <div className={box + ' mb-8'}>
        <div className="mb-2 text-sm font-medium">Cor de destaque</div>
        <div className="flex gap-3">
          {Object.entries(ACCENTS).map(([n, hex]) => (
            <button key={n} title={n} aria-label={n} onClick={() => useStore.getState().setAccent(hex)}
              style={{ background: hex }}
              className={'h-8 w-8 rounded-full ' + (hex === accent ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1a21]' : '')} />
          ))}
        </div>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Atalhos de teclado</h2>
      <div className={box + ' grid grid-cols-2 gap-x-6 gap-y-2 text-sm'}>
        {KEYS.map(([k, d]) => (
          <div key={k} className="flex items-center justify-between">
            <span className="text-white/60">{d}</span>
            <kbd className="rounded bg-white/10 px-2 py-0.5 text-xs">{k}</kbd>
          </div>
        ))}
      </div>
    </div>
  )
}
