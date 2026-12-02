import { useEffect, useState, type ReactNode } from 'react'
import { api, storage } from '../api'
import { useStore, ACCENTS, RATES } from '../store'
import { EQ_FREQS, EQ_LABELS, PRESETS } from '../eq'
import type { UpdateInfo } from '../types'

const KEYS: [string, string][] = [
  ['Espaço', 'Tocar / pausar'], ['N / P', 'Próxima / anterior'], ['← →', 'Voltar / avançar 5 s'],
  ['↑ ↓', 'Volume'], ['M', 'Mudo'], ['L', 'Curtir'], ['S', 'Aleatório'], ['R', 'Repetir'], ['Q', 'Abrir a fila'],
]

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={'relative h-6 w-11 shrink-0 rounded-full transition-colors ' + (on ? 'bg-accent' : 'bg-white/20')}>
      <span className={'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ' + (on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}
function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        {desc && <div className="mt-0.5 text-xs text-white/50">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      <div className="divide-y divide-white/5">{children}</div>
    </section>
  )
}

export function Settings() {
  const s = useStore()
  const eq = s.eq
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [hw, setHw] = useState(true)
  const [hwChanged, setHwChanged] = useState(false)
  useEffect(() => { storage.get('hwAccel', true).then(setHw) }, [])
  const [info, setInfo] = useState<{ version: string; autostart: boolean; closeToTray: boolean } | null>(null)
  const [upd, setUpd] = useState<UpdateInfo | null>(null)
  const [updMsg, setUpdMsg] = useState('')
  useEffect(() => { api.appInfo().then(setInfo).catch(() => {}) }, [])
  const checkUpdate = () => {
    setUpdMsg('Verificando…'); setUpd(null)
    api.checkUpdate()
      .then((u) => { setUpd(u); setUpdMsg(u.newer ? '' : 'Você já está na versão mais recente.') })
      .catch((e) => setUpdMsg(e.message))
  }

  const run = async (fn: () => Promise<{ connected: boolean }>) => {
    setBusy(true); setErr('')
    try { s.setConnected((await fn()).connected) }
    catch (e: any) { setErr(e.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="max-w-3xl p-6 pb-16">
      <h1 className="mb-6 text-2xl font-bold">Ajustes</h1>

      <Section title="Conta">
        <Row title="YouTube Music" desc={s.connected ? 'Conectado. Playlists, recomendações e curtidas sincronizadas.' : 'Entre com sua conta Google para usar suas playlists e recomendações.'}>
          {s.connected
            ? <button disabled={busy} onClick={() => run(api.logout)} className="rounded-full bg-white/10 px-4 py-2 text-sm">Desconectar</button>
            : <button disabled={busy} onClick={() => run(api.login)} className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">{busy ? 'Aguardando…' : 'Conectar'}</button>}
        </Row>
        <Row title="Spotify" desc="Em breve. Depende de conta Premium e das regras atuais da API do Spotify.">
          <button disabled className="rounded-full bg-white/10 px-4 py-2 text-sm opacity-50">Em breve</button>
        </Row>
        {err && <div className="py-2 text-sm text-red-300">Erro: {err}</div>}
      </Section>

      <Section title="Conteúdo explícito">
        <Row title="Permitir a reprodução de conteúdo explícito" desc="Quando desativado, as músicas marcadas com E são puladas.">
          <Toggle on={s.explicit} onChange={(v) => s.setPref('explicit', v)} label="Conteúdo explícito" />
        </Row>
      </Section>

      <Section title="Autoplay">
        <Row title="Ouça sem parar" desc="Quando a fila acabar, o YouTube Music continua tocando algo parecido.">
          <Toggle on={s.autoplay} onChange={(v) => s.setPref('autoplay', v)} label="Autoplay" />
        </Row>
      </Section>

      <Section title="Sua biblioteca">
        <Row title="Usar layout de biblioteca compacto">
          <Toggle on={s.compact} onChange={(v) => s.setPref('compact', v)} label="Layout compacto" />
        </Row>
      </Section>

      <Section title="Exibição">
        <Row title="Mostrar o painel do que está tocando ao clicar no play">
          <Toggle on={s.openNowOnPlay} onChange={(v) => s.setPref('openNowOnPlay', v)} label="Painel ao tocar" />
        </Row>
        <Row title="Mostrar notificações na área de trabalho quando a faixa mudar">
          <Toggle on={s.notify} onChange={(v) => s.setPref('notify', v)} label="Notificações" />
        </Row>
        <Row title="Videoclipes" desc="Quando desativado, a tela Tocando agora mostra só a capa e o áudio.">
          <Toggle on={s.videoMode} onChange={(v) => s.setVideoMode(v)} label="Videoclipes" />
        </Row>
        <Row title="Cor de destaque">
          <div className="flex gap-2.5">
            {Object.entries(ACCENTS).map(([n, hex]) => (
              <button key={n} title={n} aria-label={n} onClick={() => s.setAccent(hex)} style={{ background: hex }}
                className={'h-7 w-7 rounded-full ' + (hex === s.accent ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0c0c10]' : '')} />
            ))}
          </div>
        </Row>
      </Section>

      <Section title="Reprodução">
        <Row title="Fazer transição gradual de faixas">
          <div className="flex items-center gap-4">
            <input type="range" min={1} max={12} step={1} value={s.crossfade || s.lastCrossfade} disabled={s.crossfade === 0}
              onChange={(e) => s.setCrossfade(Number(e.target.value))} className="w-44 disabled:opacity-40" aria-label="Duração do crossfade" />
            <span className="w-10 text-right text-xs tabular-nums text-white/60">{s.crossfade === 0 ? 'off' : s.crossfade + ' s'}</span>
            <Toggle on={s.crossfade > 0} onChange={() => s.toggleCrossfade()} label="Crossfade" />
          </div>
        </Row>
        <Row title="Sem pausas" desc="Com o crossfade desligado, usa uma transição bem curta para esconder o silêncio entre as faixas. O player do YouTube limita o resultado.">
          <Toggle on={s.gapless} onChange={(v) => s.setPref('gapless', v)} label="Sem pausas" />
        </Row>
        <Row title="Velocidade de reprodução">
          <div className="flex flex-wrap justify-end gap-1.5">
            {RATES.map((r) => (
              <button key={r} onClick={() => s.setRate(r)}
                className={'rounded-full px-3 py-1 text-xs ' + (r === s.rate ? 'bg-white text-black' : 'bg-white/10')}>{r === 1 ? 'Normal' : r + 'x'}</button>
            ))}
          </div>
        </Row>
        <div className="mt-3 rounded-lg bg-white/5 p-4 text-xs leading-relaxed text-white/50">
          <b className="text-white/70">Qualidade do YouTube Music:</b> o áudio toca dentro do player oficial do YouTube, que decide a qualidade
          (assinar o YouTube Premium faz diferença) e não deixa o app mexer no som. O equalizador, o mono e a normalização abaixo valem para
          os <b className="text-white/70">arquivos locais</b>.
        </div>
      </Section>

      <Section title="Equalizador e áudio (arquivos locais)">
        <Row title="Equalizador" desc="Só atua nas músicas da aba Arquivos locais.">
          <Toggle on={eq.on} onChange={(v) => s.setEq({ on: v })} label="Equalizador" />
        </Row>
        <div className={'py-4 ' + (eq.on ? '' : 'opacity-50')}>
          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm text-white/60">Predefinição</span>
            <select value={PRESETS[eq.preset] ? eq.preset : 'Personalizado'} disabled={!eq.on}
              onChange={(e) => PRESETS[e.target.value] && s.setEq({ preset: e.target.value, gains: PRESETS[e.target.value] })}
              className="rounded-md bg-white/10 px-3 py-1.5 text-sm outline-none">
              {Object.keys(PRESETS).map((p) => <option key={p} value={p} className="bg-[#1a1a21]">{p}</option>)}
              {!PRESETS[eq.preset] && <option value="Personalizado" className="bg-[#1a1a21]">Personalizado</option>}
            </select>
            <button disabled={!eq.on} onClick={() => s.setEq({ preset: 'Plano', gains: PRESETS.Plano })} className="rounded-md bg-white/10 px-3 py-1.5 text-xs">Zerar</button>
          </div>
          <div className="flex items-end justify-between gap-1 rounded-lg bg-white/5 px-4 pb-3 pt-4">
            <div className="flex h-[132px] flex-col justify-between pb-6 text-[10px] text-white/30"><span>+12 dB</span><span>0</span><span>−12 dB</span></div>
            {EQ_FREQS.map((f, i) => (
              <div key={f} className="flex flex-col items-center gap-1">
                <span className="text-[10px] tabular-nums text-white/50">{eq.gains[i] > 0 ? '+' : ''}{eq.gains[i]}</span>
                <input type="range" min={-12} max={12} step={1} value={eq.gains[i] || 0} disabled={!eq.on} aria-label={'Banda de ' + EQ_LABELS[i] + ' Hz'}
                  onChange={(e) => { const g = [...eq.gains]; g[i] = Number(e.target.value); s.setEq({ gains: g, preset: 'Personalizado' }) }}
                  style={{ writingMode: 'vertical-lr' as const, direction: 'rtl' as const, height: 104, width: 22 }} />
                <span className="text-[10px] text-white/40">{EQ_LABELS[i]}</span>
              </div>
            ))}
          </div>
        </div>
        <Row title="Áudio mono" desc="Faz os alto-falantes esquerdo e direito tocarem o mesmo áudio.">
          <Toggle on={eq.mono} onChange={(v) => s.setEq({ mono: v })} label="Áudio mono" />
        </Row>
        <Row title="Normalizar o volume" desc="Aproxima o volume de músicas altas e baixas.">
          <Toggle on={eq.normalize} onChange={(v) => s.setEq({ normalize: v })} label="Normalizar volume" />
        </Row>
        <Row title="Nível do volume" desc="Alto aumenta o volume e comprime o som; em Normal ou Baixo a qualidade fica preservada.">
          <select value={eq.level} onChange={(e) => s.setEq({ level: e.target.value as any })} className="rounded-md bg-white/10 px-3 py-1.5 text-sm outline-none">
            <option value="low" className="bg-[#1a1a21]">Baixo</option>
            <option value="normal" className="bg-[#1a1a21]">Normal</option>
            <option value="high" className="bg-[#1a1a21]">Alto</option>
          </select>
        </Row>
      </Section>

      <Section title="Compatibilidade">
        <Row title="Ativar aceleração de hardware" desc={hwChanged ? 'Feche e abra o Sonora de novo para aplicar.' : 'Desative se notar travamentos ou tela preta. Vale após reiniciar.'}>
          <Toggle on={hw} onChange={(v) => { setHw(v); setHwChanged(true); storage.set('hwAccel', v) }} label="Aceleração de hardware" />
        </Row>
      </Section>

      <Section title="Aplicativo">
        <Row title="Iniciar com o Windows">
          <Toggle on={!!info?.autostart} onChange={(v) => api.setAutostart(v).then(() => setInfo((i) => i && { ...i, autostart: v }))} label="Iniciar com o Windows" />
        </Row>
        <Row title="Continuar tocando ao fechar a janela" desc="O app fica na bandeja do sistema (perto do relógio). Clique no ícone para abrir de novo, ou em Sair para fechar de vez.">
          <Toggle on={!!info?.closeToTray} onChange={(v) => api.setCloseToTray(v).then(() => setInfo((i) => i && { ...i, closeToTray: v }))} label="Fechar para a bandeja" />
        </Row>
        <Row title={'Versão ' + (info?.version ?? '…')} desc={updMsg}>
          {upd?.newer
            ? <button onClick={() => api.openExternal(upd.url)} className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">Baixar v{upd.latest}</button>
            : <button onClick={checkUpdate} className="rounded-full bg-white/10 px-4 py-2 text-sm">Verificar atualização</button>}
        </Row>
      </Section>

      <Section title="Atalhos de teclado">
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 py-3 text-sm">
          {KEYS.map(([k, d]) => (
            <div key={k} className="flex items-center justify-between">
              <span className="text-white/60">{d}</span>
              <kbd className="rounded bg-white/10 px-2 py-0.5 text-xs">{k}</kbd>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}
