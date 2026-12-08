import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { TITLES } from './data.js'
import Boot from './Boot.jsx'
import DiscCase from './DiscCase.jsx'
import { Sheet, EmptySheet } from './Panel.jsx'
import { Emblem } from './Bits.jsx'
import FitBox from './FitBox.jsx'
import * as sfx from './sfx.js'
import { shortDate } from './useRepoStats.js'

const MOTION_KEY = 'sanity-motion'

// newest push across the three repos, from the fallback values in data.js
const LAST_PATCH = TITLES.map((t) => t.pushed).sort().at(-1)

// Motion starts from the device's "reduce motion" setting, but the MOTION button
// in the header overrides it, and that choice is remembered.
function initialMotion() {
  try {
    const v = localStorage.getItem(MOTION_KEY)
    if (v === '1') return true
    if (v === '0') return false
  } catch {
    /* storage blocked */
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Boot plays once per tab session, and only with motion on.
function shouldBoot(motion) {
  if (!motion) return false
  try {
    return !sessionStorage.getItem('booted')
  } catch {
    return true
  }
}

export default function App() {
  const [motion, setMotion] = useState(initialMotion)
  const reduced = !motion
  const [booting, setBooting] = useState(() => shouldBoot(motion))

  useEffect(() => {
    document.documentElement.dataset.motion = motion ? 'on' : 'off'
  }, [motion])

  const toggleMotion = () => {
    const next = !motion
    try {
      localStorage.setItem(MOTION_KEY, next ? '1' : '0')
    } catch {
      /* storage blocked */
    }
    setMotion(next)
    sfx.play(next ? 'on' : 'tick')
  }
  const [selectedId, setSelectedId] = useState(null)
  const panelRef = useRef(null)
  const selected = TITLES.find((t) => t.id === selectedId)

  const finishBoot = useCallback(() => {
    try {
      sessionStorage.setItem('booted', '1')
    } catch {
      /* storage blocked */
    }
    setBooting(false)
  }, [])

  const [muted, setMutedState] = useState(sfx.isMuted)
  const toggleSound = () => {
    const next = !muted
    sfx.setMuted(next)
    setMutedState(next)
    if (!next) sfx.play('on')
  }

  const pick = (id) => {
    const index = TITLES.findIndex((t) => t.id === id)
    const closing = selectedId === id
    sfx.play(closing ? 'close' : 'open', { index })
    setSelectedId(closing ? null : id)
    // on phones the panel is under the shelf, so bring it into view
    if (window.matchMedia('(max-width: 900px)').matches) {
      setTimeout(() => panelRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 120)
    }
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || !selectedId) return
      sfx.play('close', { index: TITLES.findIndex((t) => t.id === selectedId) })
      setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  return (
    <MotionConfig reducedMotion={motion ? 'never' : 'always'}>
      <AnimatePresence>{booting && <Boot key="boot" onDone={finishBoot} />}</AnimatePresence>

      {!booting && (
        <div className="page">
          <header className="mast">
            <div className="mast-id">
              <Emblem className="mast-emblem" />
              <div className="mast-meta">
                <span>sanity.media</span>
                <span>
                  {TITLES.length} apps / last patch {shortDate(LAST_PATCH)}
                </span>
              </div>
            </div>
            <div className="mast-right">
              <button
                type="button"
                className="mast-btn"
                aria-label="Contents: close the open case"
                onClick={() => selectedId && pick(selectedId)}
              >
                <span className="lbl">Contents </span>
                <svg viewBox="0 0 20 16" aria-hidden="true" className="book">
                  <path d="M10 3C8 1.6 4.6 1.2 1 1.6v11.8c3.6-.4 7 0 9 1.4 2-1.4 5.4-1.8 9-1.4V1.6C15.4 1.2 12 1.6 10 3ZM10 3v11.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="mast-btn"
                aria-pressed={motion}
                aria-label={motion ? 'Turn animations off' : 'Turn animations on'}
                title="Animations. Starts from your device's reduce-motion setting."
                onClick={toggleMotion}
              >
                <span aria-hidden="true" className="ico">{motion ? '▶' : '❚❚'}</span>
                <span className="lbl"> Motion {motion ? 'on' : 'off'}</span>
              </button>
              <button
                type="button"
                className="mast-btn"
                aria-pressed={!muted}
                aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                onClick={toggleSound}
              >
                <span aria-hidden="true" className="ico">{muted ? '×' : '♪'}</span>
                <span className="lbl"> Sound {muted ? 'off' : 'on'}</span>
              </button>
            </div>
          </header>

          <div className="ticker" aria-hidden="true">
            <div className="ticker-track">
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <span key={k}>
                  {TITLES.map((t) => (
                    <span key={t.id}>
                      {t.name.toUpperCase()} {t.version} <b>★</b>{' '}
                    </span>
                  ))}
                  ANDROID <b>★</b> ANDROID AUTO <b>★</b> WINDOWS <b>★</b> 3 TITLES ON THE SHELF <b>★</b>{' '}
                </span>
              ))}
            </div>
          </div>

          <main className="layout">
            <section className="left">
              <div className="hero">
                <h1 className="hero-name">Joel Samuel</h1>
                <p className="hero-intro">
                  A music player with a big EQ, live car data for your phone and Android Auto, and
                  per-app audio routing for Windows. I use all three and I keep patching them.
                </p>
              </div>

              <div className="shelf" role="group" aria-label="Projects">
                {TITLES.map((t, i) => (
                  <DiscCase
                    key={t.id}
                    title={t}
                    index={i}
                    reduced={reduced}
                    selected={t.id === selectedId}
                    dimmed={selectedId !== null && t.id !== selectedId}
                    onSelect={() => pick(t.id)}
                  />
                ))}
              </div>
              <div className="ledge">
                <span>{String(TITLES.length).padStart(2, '0')} TITLES</span>
                <span>CLICK A CASE</span>
                <span>ESC TO EJECT</span>
              </div>
            </section>

            <aside className="right" id="sheet" ref={panelRef} aria-live="polite">
              <FitBox>
                <AnimatePresence mode="wait">
                  {selected ? (
                    <Sheet key={selected.id} title={selected} reduced={reduced} />
                  ) : (
                    <EmptySheet key="empty" titles={TITLES} onPick={pick} />
                  )}
                </AnimatePresence>
              </FitBox>
            </aside>
          </main>

          <footer className="foot">
            <span>© 2026 byjoelsamuel</span>
            <span>@byjoelsamuel on insta &amp; yt</span>
            <a
              href="https://github.com/byjoelsamuel"
              target="_blank"
              rel="noreferrer"
              onClick={() => sfx.play('link')}
            >
              github.com/byjoelsamuel
            </a>
          </footer>
        </div>
      )}
    </MotionConfig>
  )
}
