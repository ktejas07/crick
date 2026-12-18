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
  return clean.length > 10 ? `${clean.slice(0, 9)}…` : clean
}

function BattingChart({ entries }) {
  const [selectedIdx, setSelectedIdx] = useState(entries.length - 1)
  const active = entries[selectedIdx] || entries[entries.length - 1]
  const maxRuns = Math.max(10, ...entries.map(e => e.runs))

  if (entries.length === 0) {
    return (
      <Card animate={false} className="text-center py-6">
        <p className="text-white/40 text-xs">No batting innings recorded yet.</p>
      </Card>
    )
  }

  return (
    <Card animate={false} className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={14} className="text-gold" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Batting · Runs per Match
          </span>
        </div>
        <span className="text-[11px] text-white/40">{entries.length} inn</span>
      </div>

      {/* Selected match detail pill */}
      {active && (
        <div className="bg-midnight-100 border border-gold/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-white/70 font-medium truncate">{active.matchTitle}</span>
          <span className="text-gold font-bold whitespace-nowrap">
            {active.runs}{active.isOut ? '' : '*'} ({active.balls}b · SR {strikeRate(active.runs, active.balls)})
          </span>
        </div>
      )}

      {/* Bars */}
      <div className="overflow-x-auto pb-1">
        <div
          className="flex items-end gap-2.5 pt-5 pb-1 min-w-full"
          style={{ width: entries.length > 6 ? `${entries.length * 48}px` : '100%' }}
        >
          {entries.map((entry, idx) => {
            const pct = Math.max(6, Math.round((entry.runs / maxRuns) * 100))
            const isSelected = idx === selectedIdx
            return (
              <button
                key={`${entry.matchId}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="flex-1 min-w-[38px] flex flex-col items-center gap-1.5 group focus:outline-none"
              >
                <span className={`text-[11px] font-display font-bold transition-colors ${
                  isSelected ? 'text-gold-bright' : 'text-white/60 group-hover:text-white'
                }`}>
                  {entry.runs}{entry.isOut ? '' : '*'}
                </span>
                <div className="w-full h-28 flex items-end justify-center bg-midnight-100/60 rounded-lg p-1 border border-border/40">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.4, delay: idx * 0.04 }}
                    className={`w-full rounded-md transition-all ${
                      isSelected
                        ? 'bg-gradient-to-t from-gold to-gold-bright shadow-gold'
                        : 'bg-gradient-to-t from-gold/60 to-gold/85 opacity-80 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <span className={`text-[10px] truncate max-w-[44px] ${
                  isSelected ? 'text-gold font-semibold' : 'text-white/40'
                }`}>
                  {shortTitle(entry.matchTitle, idx)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

function BowlingChart({ entries }) {
  const [selectedIdx, setSelectedIdx] = useState(entries.length - 1)
  const active = entries[selectedIdx] || entries[entries.length - 1]
  const maxWickets = Math.max(1, ...entries.map(e => e.wickets))

  if (entries.length === 0) {
    return (
      <Card animate={false} className="text-center py-6">
        <p className="text-white/40 text-xs">No bowling spells recorded yet.</p>
      </Card>
    )
  }

  return (
    <Card animate={false} className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={14} className="text-sapphire-light" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Bowling · Wickets & Economy
          </span>
        </div>
        <span className="text-[11px] text-white/40">{entries.length} spells</span>
      </div>

      {/* Selected spell detail pill */}
      {active && (
        <div className="bg-midnight-100 border border-sapphire/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-white/70 font-medium truncate">{active.matchTitle}</span>
          <span className="text-sapphire-light font-bold whitespace-nowrap">
            {active.wickets}/{active.runs} ({Math.floor(active.balls / 6)}.{active.balls % 6} ov · Econ {economy(active.runs, active.balls)})
          </span>
        </div>
      )}

      {/* Bars */}
      <div className="overflow-x-auto pb-1">
        <div
          className="flex items-end gap-2.5 pt-5 pb-1 min-w-full"
          style={{ width: entries.length > 6 ? `${entries.length * 48}px` : '100%' }}
        >
          {entries.map((entry, idx) => {
            const pct = entry.wickets === 0
              ? 10
              : Math.max(18, Math.round((entry.wickets / maxWickets) * 100))
            const isSelected = idx === selectedIdx
            return (
              <button
                key={`${entry.matchId}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="flex-1 min-w-[38px] flex flex-col items-center gap-1.5 group focus:outline-none"
              >
                <span className={`text-[11px] font-display font-bold transition-colors ${
                  isSelected ? 'text-danger' : 'text-white/60 group-hover:text-white'
                }`}>
                  {entry.wickets}/{entry.runs}
                </span>
                <div className="w-full h-28 flex items-end justify-center bg-midnight-100/60 rounded-lg p-1 border border-border/40">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.4, delay: idx * 0.04 }}
                    className={`w-full rounded-md transition-all ${
                      entry.wickets === 0
                        ? 'bg-sapphire/35'
                        : isSelected
                          ? 'bg-gradient-to-t from-danger to-rose-400 shadow-[0_0_12px_rgba(248,113,113,0.4)]'
                          : 'bg-gradient-to-t from-danger/60 to-danger/85 opacity-80 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <span className={`text-[10px] truncate max-w-[44px] ${
                  isSelected ? 'text-sapphire-light font-semibold' : 'text-white/40'
                }`}>
                  {shortTitle(entry.matchTitle, idx)}
                </span>
              </button>
            )
          })}
        </div>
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
      <BattingChart entries={battingEntries} />
      <BowlingChart entries={bowlingEntries} />
    </section>
  )
}
