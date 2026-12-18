import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp } from 'lucide-react'
import Card from './ui/Card'
import { strikeRate, economy } from '../utils/cricketEngine'

function toMillis(date) {
  if (!date) return 0
  if (typeof date === 'number') return date
  if (typeof date?.toMillis === 'function') return date.toMillis()
  if (typeof date?.seconds === 'number') return date.seconds * 1000
  const parsed = Date.parse(date)
  return Number.isNaN(parsed) ? 0 : parsed
}

function shortTitle(title = '', index) {
  const clean = title.trim()
  if (!clean) return `M${index + 1}`
  return clean.length > 9 ? `${clean.slice(0, 8)}…` : clean
}

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const midX = (p0.x + p1.x) / 2
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
}

function buildAreaPath(points, baselineY) {
  if (points.length === 0) return ''
  const line = buildSmoothPath(points)
  const last = points[points.length - 1]
  const first = points[0]
  return `${line} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`
}

function BattingLineChart({ entries }) {
  const [selectedIdx, setSelectedIdx] = useState(entries.length - 1)
  const active = entries[selectedIdx] || entries[entries.length - 1]

  if (entries.length === 0) {
    return (
      <Card animate={false} className="text-center py-6">
        <p className="text-white/40 text-xs">No batting innings recorded yet.</p>
      </Card>
    )
  }

  const height = 156
  const padTop = 22
  const padBottom = 26
  const padLeft = 28
  const padRight = 18
  const plotH = height - padTop - padBottom
  const minStep = 54
  const width = Math.max(300, padLeft + padRight + Math.max(1, entries.length - 1) * minStep)

  const maxRuns = Math.max(10, ...entries.map(e => e.runs))
  const niceMax = Math.ceil(maxRuns / 10) * 10
  const avgRuns = entries.reduce((sum, e) => sum + e.runs, 0) / entries.length
  const avgY = padTop + plotH - (avgRuns / niceMax) * plotH

  const points = entries.map((e, i) => {
    const x = entries.length === 1
      ? width / 2
      : padLeft + (i / (entries.length - 1)) * (width - padLeft - padRight)
    const y = padTop + plotH - (e.runs / niceMax) * plotH
    return { x, y, ...e, idx: i }
  })

  const linePath = buildSmoothPath(points)
  const areaPath = buildAreaPath(points, padTop + plotH)
  const yTicks = [0, Math.round(niceMax / 2), niceMax]

  return (
    <Card animate={false} className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={14} className="text-gold" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Batting · Runs Progression
          </span>
        </div>
        <span className="text-[11px] text-white/40">Avg {avgRuns.toFixed(1)}</span>
      </div>

      {active && (
        <div className="bg-midnight-100 border border-gold/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-white/70 font-medium truncate">{active.matchTitle}</span>
          <span className="text-gold font-bold whitespace-nowrap">
            {active.runs}{active.isOut ? '' : '*'} ({active.balls}b · SR {strikeRate(active.runs, active.balls)})
          </span>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: `${width}px`, height: `${height}px` }}
          className="block min-w-full"
        >
          <defs>
            <linearGradient id="batAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {yTicks.map(tick => {
            const y = padTop + plotH - (tick / niceMax) * plotH
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.35)"
                  fontSize="9"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Career average reference line */}
          {entries.length > 1 && (
            <line
              x1={padLeft}
              y1={avgY}
              x2={width - padRight}
              y2={avgY}
              stroke="rgba(251,191,36,0.35)"
              strokeDasharray="4 4"
            />
          )}

          {/* Area fill */}
          {points.length > 1 && (
            <path d={areaPath} fill="url(#batAreaGrad)" />
          )}

          {/* Smooth line */}
          {points.length > 1 && (
            <motion.path
              d={linePath}
              fill="none"
              stroke="#FBBF24"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          )}

          {/* Interactive nodes */}
          {points.map(pt => {
            const isSelected = pt.idx === selectedIdx
            return (
              <g
                key={`${pt.matchId}-${pt.idx}`}
                onClick={() => setSelectedIdx(pt.idx)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="9"
                    fill="rgba(251,191,36,0.2)"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? '5' : '3.8'}
                  fill={isSelected ? '#FDE68A' : '#F59E0B'}
                  stroke="#080C14"
                  strokeWidth="1.5"
                />
                <text
                  x={pt.x}
                  y={pt.y - 9}
                  textAnchor="middle"
                  fill={isSelected ? '#FDE68A' : 'rgba(255,255,255,0.75)'}
                  fontSize="10"
                  fontWeight={isSelected ? '700' : '600'}
                >
                  {pt.runs}{pt.isOut ? '' : '*'}
                </text>
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fill={isSelected ? '#FBBF24' : 'rgba(255,255,255,0.4)'}
                  fontSize="9"
                  fontWeight={isSelected ? '700' : '400'}
                >
                  {shortTitle(pt.matchTitle, pt.idx)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </Card>
  )
}

function BowlingLineChart({ entries }) {
  const [selectedIdx, setSelectedIdx] = useState(entries.length - 1)
  const active = entries[selectedIdx] || entries[entries.length - 1]

  if (entries.length === 0) {
    return (
      <Card animate={false} className="text-center py-6">
        <p className="text-white/40 text-xs">No bowling spells recorded yet.</p>
      </Card>
    )
  }

  const height = 160
  const padTop = 22
  const padBottom = 26
  const padLeft = 24
  const padRight = 24
  const plotH = height - padTop - padBottom
  const minStep = 56
  const width = Math.max(300, padLeft + padRight + Math.max(1, entries.length - 1) * minStep)

  const maxWickets = Math.max(2, ...entries.map(e => e.wickets))
  const econs = entries.map(e => Number(economy(e.runs, e.balls)))
  const maxEcon = Math.max(12, Math.ceil(Math.max(...econs) / 2) * 2)

  const wicketPoints = entries.map((e, i) => {
    const x = entries.length === 1
      ? width / 2
      : padLeft + (i / (entries.length - 1)) * (width - padLeft - padRight)
    const y = padTop + plotH - (e.wickets / maxWickets) * plotH
    return { x, y, ...e, econ: econs[i], idx: i }
  })

  const econPoints = entries.map((e, i) => {
    const x = entries.length === 1
      ? width / 2
      : padLeft + (i / (entries.length - 1)) * (width - padLeft - padRight)
    const y = padTop + plotH - (Math.min(maxEcon, econs[i]) / maxEcon) * plotH
    return { x, y, econ: econs[i], idx: i }
  })

  const wicketLine = buildSmoothPath(wicketPoints)
  const wicketArea = buildAreaPath(wicketPoints, padTop + plotH)
  const econLine = buildSmoothPath(econPoints)
  const yTicks = [0, Math.ceil(maxWickets / 2), maxWickets]

  return (
    <Card animate={false} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={14} className="text-sapphire-light" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Bowling · Wickets & Economy
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[10px]">
          <span className="flex items-center gap-1 text-danger">
            <span className="w-2 h-2 rounded-full bg-danger inline-block" /> Wkts
          </span>
          <span className="flex items-center gap-1 text-sapphire-light">
            <span className="w-2 h-2 rounded-full bg-sapphire-light inline-block" /> Econ
          </span>
        </div>
      </div>

      {active && (
        <div className="bg-midnight-100 border border-sapphire/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-white/70 font-medium truncate">{active.matchTitle}</span>
          <span className="text-sapphire-light font-bold whitespace-nowrap">
            {active.wickets}/{active.runs} ({Math.floor(active.balls / 6)}.{active.balls % 6} ov · Econ {economy(active.runs, active.balls)})
          </span>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: `${width}px`, height: `${height}px` }}
          className="block min-w-full"
        >
          <defs>
            <linearGradient id="bowlAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F87171" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F87171" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {yTicks.map(tick => {
            const y = padTop + plotH - (tick / maxWickets) * plotH
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.35)"
                  fontSize="9"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Economy secondary line */}
          {econPoints.length > 1 && (
            <motion.path
              d={econLine}
              fill="none"
              stroke="#60A5FA"
              strokeWidth="1.75"
              strokeDasharray="4 3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          )}

          {/* Wickets area + line */}
          {wicketPoints.length > 1 && (
            <path d={wicketArea} fill="url(#bowlAreaGrad)" />
          )}
          {wicketPoints.length > 1 && (
            <motion.path
              d={wicketLine}
              fill="none"
              stroke="#F87171"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          )}

          {/* Economy dots */}
          {econPoints.map(pt => (
            <circle
              key={`econ-${pt.idx}`}
              cx={pt.x}
              cy={pt.y}
              r={pt.idx === selectedIdx ? '3.5' : '2.5'}
              fill="#60A5FA"
              opacity={pt.idx === selectedIdx ? 1 : 0.75}
            />
          ))}

          {/* Wicket interactive nodes */}
          {wicketPoints.map(pt => {
            const isSelected = pt.idx === selectedIdx
            return (
              <g
                key={`${pt.matchId}-${pt.idx}`}
                onClick={() => setSelectedIdx(pt.idx)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="9"
                    fill="rgba(248,113,113,0.2)"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? '5' : '3.8'}
                  fill={isSelected ? '#FCA5A5' : '#F87171'}
                  stroke="#080C14"
                  strokeWidth="1.5"
                />
                <text
                  x={pt.x}
                  y={pt.y - 9}
                  textAnchor="middle"
                  fill={isSelected ? '#FCA5A5' : 'rgba(255,255,255,0.75)'}
                  fontSize="10"
                  fontWeight={isSelected ? '700' : '600'}
                >
                  {pt.wickets}/{pt.runs}
                </text>
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fill={isSelected ? '#60A5FA' : 'rgba(255,255,255,0.4)'}
                  fontSize="9"
                  fontWeight={isSelected ? '700' : '400'}
                >
                  {shortTitle(pt.matchTitle, pt.idx)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </Card>
  )
}

export default function PerformanceCharts({ matchHistory = [] }) {
  const ordered = useMemo(
    () => [...matchHistory].sort((a, b) => toMillis(a.date) - toMillis(b.date)),
    [matchHistory]
  )

  const battingEntries = useMemo(
    () => ordered
      .filter(mh => mh.batting && (mh.batting.balls > 0 || mh.batting.runs > 0 || mh.batting.isOut))
      .map(mh => ({
        matchId: mh.matchId,
        matchTitle: mh.matchTitle,
        runs: mh.batting.runs || 0,
        balls: mh.batting.balls || 0,
        isOut: Boolean(mh.batting.isOut),
      })),
    [ordered]
  )

  const bowlingEntries = useMemo(
    () => ordered
      .filter(mh => mh.bowling && mh.bowling.balls > 0)
      .map(mh => ({
        matchId: mh.matchId,
        matchTitle: mh.matchTitle,
        wickets: mh.bowling.wickets || 0,
        runs: mh.bowling.runs || 0,
        balls: mh.bowling.balls || 0,
      })),
    [ordered]
  )

  if (ordered.length === 0) return null

  return (
    <section className="space-y-3">
      <h2 className="font-display font-bold text-base text-white">Performance Graphs</h2>
      <BattingLineChart entries={battingEntries} />
      <BowlingLineChart entries={bowlingEntries} />
    </section>
  )
}
