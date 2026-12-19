import type { Theme } from "./types.ts";

export const STYLES = `
:root {
  color-scheme: dark;
  --bg: #07080c;
  --bg-soft: #0d0f17;
  --panel: rgba(255, 255, 255, 0.035);
  --panel-strong: rgba(255, 255, 255, 0.06);
  --text: #edeef4;
  --muted: #9aa1b5;
  --faint: #646b7e;
  --line: rgba(255, 255, 255, 0.09);
  --line-strong: rgba(255, 255, 255, 0.16);
  --accent: #8aa4ff;
  --accent-soft: rgba(138, 164, 255, 0.14);
  --green: #45e0b0;
  --warm: #ffbf7a;
  --red: #ff7d95;
  --mono: ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  --sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --radius: 18px;
  --shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
}

* { box-sizing: border-box; }

html {
  scroll-behavior: smooth;
  scroll-padding-top: 1.5rem;
  background: var(--bg);
}

body {
  margin: 0;
  min-height: 100vh;
  overflow-x: hidden;
  background:
    radial-gradient(1100px 700px at 88% -8%, rgba(138, 164, 255, 0.13), transparent 62%),
    radial-gradient(900px 640px at -10% 12%, rgba(69, 224, 176, 0.07), transparent 58%),
    var(--bg);
  color: var(--text);
  font-family: var(--sans);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

::selection { background: var(--accent); color: #05060a; }

a { color: inherit; }

h1, h2, h3, p, dl, dd, figure { margin: 0; }

code, kbd, pre { font-family: var(--mono); }

.skip-link {
  position: fixed;
  left: 1rem;
  top: -5rem;
  z-index: 100;
  padding: 0.6rem 1rem;
  border-radius: 999px;
  background: var(--text);
  color: var(--bg);
  font-weight: 700;
  text-decoration: none;
}
.skip-link:focus { top: 1rem; }

:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 4px; }

.progress {
  position: fixed;
  inset: 0 0 auto 0;
  height: 2px;
  z-index: 70;
  transform: scaleX(0);
  transform-origin: 0 50%;
  background: linear-gradient(90deg, var(--accent), var(--green));
  pointer-events: none;
}

.shell { width: min(1080px, calc(100% - 2.5rem)); margin-inline: auto; }
.mono { font-family: var(--mono); }
.muted { color: var(--muted); }

/* ---------- hero ---------- */

.hero {
  position: relative;
  min-height: 100svh;
  display: grid;
  align-content: center;
  padding: 7rem 0 4rem;
  overflow: hidden;
}

.hero::before {
  content: "";
  position: absolute;
  inset: -20%;
  z-index: -1;
  background-image:
    radial-gradient(1.5px 1.5px at 12% 22%, rgba(255, 255, 255, 0.55), transparent 60%),
    radial-gradient(1px 1px at 68% 14%, rgba(255, 255, 255, 0.45), transparent 60%),
    radial-gradient(2px 2px at 84% 48%, rgba(138, 164, 255, 0.6), transparent 60%),
    radial-gradient(1px 1px at 32% 64%, rgba(255, 255, 255, 0.35), transparent 60%),
    radial-gradient(1.5px 1.5px at 54% 82%, rgba(69, 224, 176, 0.45), transparent 60%),
    radial-gradient(1px 1px at 92% 74%, rgba(255, 255, 255, 0.35), transparent 60%),
    radial-gradient(1px 1px at 6% 86%, rgba(255, 255, 255, 0.3), transparent 60%);
  background-size: 100% 100%;
  opacity: 0.8;
  animation: drift 48s ease-in-out infinite alternate;
}

@keyframes drift {
  from { transform: translate3d(-1%, 0, 0) scale(1); }
  to { transform: translate3d(1.5%, -1%, 0) scale(1.03); }
}

.kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.6rem;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 12px var(--green);
  animation: pulse 2.8s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.55; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.15); }
}

.hero h1 {
  margin: 0 0 1.2rem;
  font-size: clamp(3.2rem, 11vw, 8rem);
  line-height: 0.94;
  letter-spacing: -0.05em;
  font-weight: 800;
  overflow-wrap: anywhere;
  background: linear-gradient(115deg, #ffffff 8%, var(--accent) 48%, var(--green) 92%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.lede {
  max-width: 46rem;
  color: var(--muted);
  font-size: clamp(1.05rem, 2.2vw, 1.35rem);
  line-height: 1.55;
}

.repo-meta {
  margin-top: 1rem;
  color: var(--faint);
  font-family: var(--mono);
  font-size: 0.78rem;
  overflow-wrap: anywhere;
}
.repo-meta code { color: var(--muted); }

.numbers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 1px;
  margin: 2.6rem 0 2.2rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--line);
  max-width: 52rem;
}

.number { padding: 1rem 1.15rem; background: rgba(7, 8, 12, 0.82); }
.number dt {
  color: var(--faint);
  font-family: var(--mono);
  font-size: 0.62rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.number dd {
  margin-top: 0.15rem;
  font-family: var(--mono);
  font-size: clamp(1.15rem, 2.4vw, 1.55rem);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }

.button {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.72rem 1.15rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(138, 164, 255, 0.2), rgba(138, 164, 255, 0.06));
  color: var(--text);
  font: 600 0.85rem/1 var(--sans);
  text-decoration: none;
  cursor: pointer;
  transition: transform 180ms ease, border-color 180ms ease, background 180ms ease;
}
.button:hover { transform: translateY(-2px); border-color: var(--accent); }
.button.ghost { background: transparent; }
kbd {
  padding: 0.12rem 0.4rem;
  border: 1px solid var(--line-strong);
  border-bottom-width: 2px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--muted);
  font-size: 0.72rem;
}

.scroll-cue {
  margin-top: 4rem;
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  color: var(--faint);
  font-family: var(--mono);
  font-size: 0.68rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.scroll-cue::after {
  content: "";
  width: 1px;
  height: 42px;
  background: linear-gradient(var(--muted), transparent);
  animation: cue 2.6s ease-in-out infinite;
  transform-origin: top;
}
@keyframes cue {
  0%, 100% { transform: scaleY(0.3); opacity: 0.3; }
  50% { transform: scaleY(1); opacity: 1; }
}

/* ---------- chapter rail ---------- */

.rail {
  position: fixed;
  right: 1.4rem;
  top: 50%;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  max-height: 72vh;
  overflow-y: auto;
  scrollbar-width: none;
  transform: translateY(-50%);
}
.rail::-webkit-scrollbar { display: none; }

.rail-link {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  text-decoration: none;
}
.rail-link span {
  width: 8px;
  height: 8px;
  flex: none;
  border: 1px solid var(--faint);
  border-radius: 50%;
  transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}
.rail-link em {
  max-width: 11rem;
  overflow: hidden;
  color: var(--muted);
  font: 400 0.68rem/1.2 var(--mono);
  font-style: normal;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(5px);
  transition: opacity 180ms ease, transform 180ms ease;
}
.rail-link:hover em, .rail-link.active em, .rail-link:focus-visible em { opacity: 1; transform: none; }
.rail-link.active span {
  border-color: var(--accent);
  background: var(--accent);
  box-shadow: 0 0 12px var(--accent);
}

/* ---------- chapters ---------- */

.chapter { padding: 5rem 0 1rem; }

.chapter-head {
  position: relative;
  min-height: 54vh;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 4rem 0 2rem;
  border-bottom: 1px solid var(--line);
}

.chapter-num {
  position: absolute;
  right: 0;
  top: 0;
  color: transparent;
  font: 800 clamp(6rem, 19vw, 15rem)/1 var(--mono);
  letter-spacing: -0.06em;
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.08);
  user-select: none;
  pointer-events: none;
}

.chapter-kicker {
  color: var(--accent);
  font-family: var(--mono);
  font-size: 0.7rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.chapter h2 {
  margin: 0.55rem 0 0.65rem;
  max-width: 18ch;
  font-size: clamp(2.3rem, 6.5vw, 4.8rem);
  line-height: 1.02;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;
}

.chapter-meta { color: var(--muted); font-family: var(--mono); font-size: 0.78rem; }

.commits { margin: 1.5rem 0 0; }

.commit {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  gap: 0 0.85rem;
  padding-bottom: 0.6rem;
}

.commit-spine { position: relative; display: flex; justify-content: center; }
.commit-spine::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: -0.6rem;
  width: 1px;
  background: var(--line);
}
.commit:last-child .commit-spine::before { bottom: 50%; }

.commit-dot {
  width: 11px;
  height: 11px;
  margin-top: 1.7rem;
  border-radius: 50%;
  background: var(--dot, var(--accent));
  box-shadow: 0 0 14px var(--dot, var(--accent));
  z-index: 1;
}

.commit-body {
  padding: 1.05rem 0 1.3rem;
  border-bottom: 1px solid var(--line);
  transition: border-color 180ms ease, transform 180ms ease;
}
.commit:hover .commit-body { border-color: var(--line-strong); }

.commit-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem 0.8rem;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 0.7rem;
}

.hash {
  padding: 0.1rem 0.42rem;
  border-radius: 5px;
  background: var(--accent-soft);
  color: var(--accent);
}

.commit-author { display: inline-flex; align-items: center; gap: 0.4rem; min-width: 0; }

.avatar {
  display: inline-grid;
  place-items: center;
  width: 1.45rem;
  height: 1.45rem;
  flex: none;
  border-radius: 50%;
  background: var(--avatar, var(--accent));
  color: #05060a;
  font: 800 0.58rem/1 var(--sans);
  letter-spacing: 0.02em;
}

.merge-pill {
  padding: 0.05rem 0.4rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  color: var(--faint);
  font-size: 0.6rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.commit h3 {
  margin: 0.5rem 0 0.7rem;
  font-size: clamp(1rem, 1.8vw, 1.16rem);
  font-weight: 500;
  line-height: 1.45;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.commit-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.9rem;
  color: var(--faint);
  font-family: var(--mono);
  font-size: 0.68rem;
}
.add { color: var(--green); }
.del { color: var(--red); }

.churn {
  display: inline-block;
  width: 84px;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--line);
}
.churn i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--accent), var(--green));
}

/* ---------- interludes and panels ---------- */

.interlude { padding: 5.5rem 0 1rem; border-top: 1px solid var(--line); margin-top: 4rem; }
.interlude + .interlude { margin-top: 3rem; }

.section-head { max-width: 44rem; margin-bottom: 1.6rem; }
.eyebrow {
  color: var(--green);
  font-family: var(--mono);
  font-size: 0.68rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.section-head h2 {
  margin: 0.4rem 0 0.6rem;
  font-size: clamp(1.8rem, 4.5vw, 3rem);
  line-height: 1.08;
  letter-spacing: -0.035em;
}
.section-head p { color: var(--muted); }

.panel {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.045), rgba(255, 255, 255, 0.012));
  box-shadow: var(--shadow);
  padding: clamp(1.1rem, 2.8vw, 1.9rem);
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  gap: 1.1rem;
  align-items: start;
}

.panel h3 { margin-bottom: 0.3rem; font-size: 1.05rem; letter-spacing: -0.01em; }
.panel > p { margin-bottom: 1rem; color: var(--muted); font-size: 0.9rem; }

.chart { margin: 0; }
.chart svg { display: block; width: 100%; height: auto; overflow: visible; }
.chart text { fill: var(--faint); font-family: var(--mono); font-size: 11px; }
.chart .grid-line { stroke: rgba(255, 255, 255, 0.07); stroke-width: 1; }
.chart .bar-ins { fill: var(--green); opacity: 0.85; }
.chart .bar-del { fill: var(--red); opacity: 0.72; }
.chart .commit-line { fill: none; stroke: var(--warm); stroke-width: 1.5; opacity: 0.8; }
.chart .commit-dot { fill: var(--warm); opacity: 0.9; }

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.1rem;
  margin-top: 0.9rem;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 0.68rem;
}
.legend span { display: inline-flex; align-items: center; gap: 0.4rem; }
.swatch { width: 9px; height: 9px; border-radius: 2px; background: var(--swatch, var(--accent)); }

.constellation svg { display: block; width: 100%; height: auto; }
.constellation .orbit { fill: none; stroke: rgba(255, 255, 255, 0.06); stroke-dasharray: 2 6; }
.constellation .edge { stroke: var(--accent); }
.constellation .star-label {
  fill: var(--muted);
  font-family: var(--mono);
  font-size: 10.5px;
}
.constellation .hub-label {
  fill: var(--text);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
}
.constellation figcaption { margin-top: 0.9rem; color: var(--faint); font-size: 0.78rem; }

.hotspots { margin: 0; padding: 0; list-style: none; }
.hotspot { padding: 0.7rem 0; border-top: 1px solid var(--line); }
.hotspot:first-child { border-top: 0; padding-top: 0; }
.hotspot-top { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
.hotspot-path {
  min-width: 0;
  overflow: hidden;
  color: var(--text);
  font-family: var(--mono);
  font-size: 0.78rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hotspot-count { flex: none; color: var(--muted); font-family: var(--mono); font-size: 0.68rem; }
.bar { height: 5px; margin: 0.4rem 0 0.28rem; overflow: hidden; border-radius: 999px; background: var(--line); }
.bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--accent), var(--green)); }
.hotspot-meta { color: var(--faint); font-family: var(--mono); font-size: 0.64rem; }

.cast { padding: 4.5rem 0 1rem; }
.cast-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 1rem;
}
.person { padding: 1.1rem; }
.person-head { display: flex; align-items: center; gap: 0.7rem; min-width: 0; }
.avatar-lg { width: 2.4rem; height: 2.4rem; font-size: 0.8rem; }
.person h3 { font-size: 0.95rem; line-height: 1.2; overflow-wrap: anywhere; }
.person p { margin-top: 0.15rem; overflow: hidden; color: var(--faint); font-family: var(--mono); font-size: 0.64rem; text-overflow: ellipsis; white-space: nowrap; }
.person-stats { display: flex; justify-content: space-between; gap: 1rem; margin-top: 1rem; }
.person-stats dt { color: var(--faint); font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.1em; text-transform: uppercase; }
.person-stats dd { font-family: var(--mono); font-size: 0.8rem; }
.person-stats small { color: var(--muted); font-size: 0.66rem; }
.meter { height: 3px; margin-top: 0.7rem; overflow: hidden; border-radius: 999px; background: var(--line); }
.meter i { display: block; height: 100%; border-radius: inherit; background: var(--accent); }
.more { margin-top: 1rem; color: var(--faint); font-family: var(--mono); font-size: 0.72rem; }

.biggest { margin: 0; padding: 0; list-style: none; counter-reset: rank; }
.biggest li {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) auto;
  gap: 0.8rem;
  align-items: baseline;
  padding: 0.8rem 0;
  border-top: 1px solid var(--line);
}
.biggest li:first-child { border-top: 0; }
.biggest-index { color: var(--faint); font-family: var(--mono); font-size: 0.7rem; }
.biggest h3 { font-size: 0.9rem; font-weight: 500; line-height: 1.35; overflow-wrap: anywhere; }
.biggest small { display: block; margin-top: 0.2rem; color: var(--faint); font-family: var(--mono); font-size: 0.62rem; }
.biggest-churn { color: var(--muted); font-family: var(--mono); font-size: 0.68rem; white-space: nowrap; }

.empty {
  padding: 3rem 1.5rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  color: var(--muted);
  text-align: center;
}
.empty strong { display: block; margin-bottom: 0.3rem; color: var(--text); }

.outro { padding: 5rem 0 3rem; text-align: center; }
.outro p { color: var(--faint); font-family: var(--mono); font-size: 0.7rem; }
.outro .wordmark { margin-bottom: 0.4rem; color: var(--muted); font-size: 0.85rem; letter-spacing: 0.2em; text-transform: uppercase; }

.noscript {
  position: fixed;
  inset: auto 1rem 1rem 1rem;
  z-index: 80;
  padding: 0.8rem 1rem;
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  background: var(--bg-soft);
  color: var(--muted);
  font-size: 0.8rem;
  text-align: center;
}

/* ---------- shortcuts dialog ---------- */

.shortcuts {
  width: min(430px, calc(100% - 2rem));
  border: 1px solid var(--line-strong);
  border-radius: var(--radius);
  background: #0d0f17;
  color: var(--text);
  box-shadow: var(--shadow);
  padding: 1.6rem;
}
.shortcuts::backdrop { background: rgba(0, 0, 0, 0.62); backdrop-filter: blur(6px); }
.shortcuts h2 { font-size: 1.15rem; letter-spacing: -0.02em; }
.shortcuts dl { display: grid; grid-template-columns: auto 1fr; gap: 0.6rem 1rem; margin: 1rem 0 1.4rem; }
.shortcuts dt { white-space: nowrap; }
.shortcuts dd { color: var(--muted); font-size: 0.85rem; }
.shortcuts form { margin: 0; text-align: right; }

/* ---------- reveal ---------- */

.reveal-ready [data-reveal] {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 700ms ease, transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
}
.reveal-ready [data-reveal].in { opacity: 1; transform: none; }
.reveal-ready .commit[data-reveal]:nth-child(2n) { transition-delay: 50ms; }

/* ---------- responsive ---------- */

@media (max-width: 900px) {
  .rail { display: none; }
  .chapter-head { min-height: 42vh; }
  .chapter-num { opacity: 0.55; }
}

@media (max-width: 620px) {
  .shell { width: calc(100% - 1.5rem); }
  .hero { padding-top: 5.5rem; }
  .commit { grid-template-columns: 24px minmax(0, 1fr); gap: 0 0.55rem; }
  .commit-dot { width: 9px; height: 9px; }
  .chapter { padding-top: 3.5rem; }
  .chapter-head { min-height: 34vh; }
  .chapter h2 { max-width: none; }
  .interlude { padding-top: 4rem; }
  .biggest li { grid-template-columns: 1.4rem minmax(0, 1fr); }
  .biggest-churn { grid-column: 2; }
}

/* ---------- reduced motion ---------- */

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
  .hero::before { animation: none; }
  .scroll-cue::after { animation: none; }
}

@media print {
  .progress, .rail, .hero-actions, .scroll-cue, .shortcuts { display: none !important; }
  body { background: #fff; color: #111; }
  .panel, .commit-body, .chapter-head { border-color: #ddd; }
  .hero h1 { color: #111; -webkit-text-fill-color: currentColor; }
}
`;

/**
 * Overrides for a light page. The base styles are built around a dark stage, so
 * this flips the palette variables and the few rules that hard-code dark tints.
 */
const LIGHT_THEME = `
html[data-theme="light"] {
  color-scheme: light;
  --bg: #f7f8fb;
  --bg-soft: #eef1f7;
  --panel: rgba(15, 23, 42, 0.035);
  --panel-strong: rgba(15, 23, 42, 0.06);
  --text: #171a23;
  --muted: #565e70;
  --faint: #7c8496;
  --line: rgba(15, 23, 42, 0.1);
  --line-strong: rgba(15, 23, 42, 0.2);
  --accent: #4a63d8;
  --accent-soft: rgba(74, 99, 216, 0.12);
  --green: #0f8f6a;
  --warm: #a86400;
  --red: #c2314d;
  --shadow: 0 24px 80px rgba(24, 34, 64, 0.12);
}
html[data-theme="light"] body {
  background:
    radial-gradient(1100px 700px at 88% -8%, rgba(74, 99, 216, 0.12), transparent 62%),
    radial-gradient(900px 640px at -10% 12%, rgba(15, 143, 106, 0.08), transparent 58%),
    var(--bg);
}
html[data-theme="light"] ::selection { color: #fff; }
html[data-theme="light"] .hero::before { opacity: 0.35; }
html[data-theme="light"] .hero h1 {
  background: linear-gradient(115deg, #1b2233 8%, var(--accent) 48%, var(--green) 92%);
}
html[data-theme="light"] .number { background: rgba(255, 255, 255, 0.82); }
html[data-theme="light"] kbd { background: rgba(15, 23, 42, 0.05); }
html[data-theme="light"] .panel {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.55));
}
html[data-theme="light"] .chart .grid-line { stroke: rgba(15, 23, 42, 0.1); }
html[data-theme="light"] .constellation .orbit { stroke: rgba(15, 23, 42, 0.12); }
html[data-theme="light"] .chapter-num { -webkit-text-stroke-color: rgba(15, 23, 42, 0.12); }
html[data-theme="light"] .shortcuts { background: var(--bg-soft); }
html[data-theme="light"] .shortcuts::backdrop { background: rgba(20, 30, 50, 0.35); }
`;

/** Extra CSS for a theme: nothing for dark, the overrides for light, and a media query for auto. */
export function themeOverrides(theme: Theme): string {
  if (theme === "dark") return "";
  if (theme === "light") return LIGHT_THEME;
  const auto = LIGHT_THEME.replaceAll('html[data-theme="light"]', 'html[data-theme="auto"]');
  return `@media (prefers-color-scheme: light) {\n${auto}}\n`;
}
