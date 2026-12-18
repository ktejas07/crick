import { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { motion } from 'framer-motion'
import { Award, Flame, Shield, Swords, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { db } from '../firebase'
import AppLayout from '../components/Layout/AppLayout'
import Avatar from '../components/ui/Avatar'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import {
  buildLeaderboardData,
  getAllRounderRankings,
  getBattingRankings,
  getBowlingRankings,
  getStatLeaders,
} from '../utils/leaderboardHelper'

const TABS = [
  { key: 'allrounder', label: 'All-Rounder', icon: Award },
  { key: 'batting',    label: 'Batting',     icon: Swords },
  { key: 'bowling',    label: 'Bowling',     icon: Shield },
  { key: 'records',    label: 'Records',     icon: Flame },
]

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="w-7 h-7 rounded-lg bg-gold text-midnight font-display font-black text-xs flex items-center justify-center shadow-gold flex-shrink-0">
        #1
      </span>
    )
  }
  if (rank === 2) {
    return (
      <span className="w-7 h-7 rounded-lg bg-white/20 text-white font-display font-bold text-xs flex items-center justify-center flex-shrink-0">
        #2
      </span>
    )
  }
  if (rank === 3) {
    return (
      <span className="w-7 h-7 rounded-lg bg-amber-700/40 text-amber-300 border border-amber-500/30 font-display font-bold text-xs flex items-center justify-center flex-shrink-0">
        #3
      </span>
    )
  }
  return (
    <span className="w-7 h-7 rounded-lg bg-midnight-200 text-white/40 font-display font-bold text-xs flex items-center justify-center flex-shrink-0">
      {rank}
    </span>
  )
}

export default function Leaderboard() {
  const [players, setPlayers] = useState([])
  const [matches, setMatches] = useState([])
  const [loadingPlayers, setLoadingPlayers] = useState(true)
  const [loadingMatches, setLoadingMatches] = useState(true)
  const [tab, setTab] = useState('allrounder')

  useEffect(() => {
    const unsubPlayers = onSnapshot(
      query(collection(db, 'players'), orderBy('name')),
      snap => {
        setPlayers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoadingPlayers(false)
      },
      () => setLoadingPlayers(false),
    )

    const unsubMatches = onSnapshot(
      collection(db, 'matches'),
      snap => {
        setMatches(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoadingMatches(false)
      },
      () => setLoadingMatches(false),
    )

    return () => {
      unsubPlayers()
      unsubMatches()
    }
  }, [])

  const entries = useMemo(() => buildLeaderboardData(players, matches), [players, matches])
  const allRounders = useMemo(() => getAllRounderRankings(entries), [entries])
  const battingRanks = useMemo(() => getBattingRankings(entries), [entries])
  const bowlingRanks = useMemo(() => getBowlingRankings(entries), [entries])
  const statLeaders = useMemo(() => getStatLeaders(entries), [entries])

  const loading = loadingPlayers || loadingMatches

  return (
    <AppLayout title="Leaderboard">
      <div className="page-container space-y-4 pt-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-2xl text-white">Leaderboard</h1>
            <p className="text-white/40 text-xs">Rankings by Strike Rate, Economy & Milestones</p>
          </div>
          <Badge variant="gold">{entries.length} players</Badge>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                tab === key
                  ? 'bg-gold text-midnight shadow-gold'
                  : 'bg-midnight-200 text-white/55 border border-border hover:text-white'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : (
          <>
            {/* ── ALL-ROUNDER RANKINGS ── */}
            {tab === 'allrounder' && (
              <div className="space-y-2.5">
                <p className="text-white/40 text-xs">
                  Ranked by combined batting & bowling impact
                </p>
                {allRounders.length === 0 ? (
                  <EmptyState text="Play a match to populate all-rounder rankings." />
                ) : (
                  allRounders.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Link to={`/player/${p.id}`}>
                        <div className={`flex items-center gap-3 bg-card border rounded-xl p-3 transition-all hover:border-sapphire/40 ${
                          i === 0 ? 'border-gold/40 shadow-gold' : 'border-border'
                        }`}>
                          <RankBadge rank={i + 1} />
                          <Avatar name={p.name} photoURL={p.photoURL} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-white text-sm truncate">{p.name}</p>
                            <p className="text-xs text-white/40">
                              {p.batting.runs}R (SR {p.batting.strikeRate}) · {p.bowling.wickets}W (Econ {p.bowling.economy})
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-display font-black text-lg text-gold">
                              {p.rating !== null ? p.rating : '-'}
                            </p>
                            <p className="text-[10px] text-white/35">/ 10</p>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* ── BATTING RANKINGS (BY STRIKE RATE) ── */}
            {tab === 'batting' && (
              <div className="space-y-2.5">
                <p className="text-white/40 text-xs">
                  Ranked by Strike Rate (highest first)
                </p>
                {battingRanks.length === 0 ? (
                  <EmptyState text="No batting innings recorded yet." />
                ) : (
                  battingRanks.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Link to={`/player/${p.id}`}>
                        <div className={`flex items-center gap-3 bg-card border rounded-xl p-3 transition-all hover:border-sapphire/40 ${
                          i === 0 ? 'border-gold/40 shadow-gold' : 'border-border'
                        }`}>
                          <RankBadge rank={i + 1} />
                          <Avatar name={p.name} photoURL={p.photoURL} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-white text-sm truncate">{p.name}</p>
                            <p className="text-xs text-white/40">
                              {p.batting.runs}R ({p.batting.balls}b) · {p.batting.fours}×4 · {p.batting.sixes}×6
                              {p.batting.fifties > 0 ? ` · ${p.batting.fifties}×50` : ''}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-display font-black text-lg text-gold">{p.batting.strikeRate}</p>
                            <p className="text-[10px] text-white/35">SR</p>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* ── BOWLING RANKINGS (BY ECONOMY) ── */}
            {tab === 'bowling' && (
              <div className="space-y-2.5">
                <p className="text-white/40 text-xs">
                  Ranked by Economy Rate (lowest first)
                </p>
                {bowlingRanks.length === 0 ? (
                  <EmptyState text="No bowling spells recorded yet." />
                ) : (
                  bowlingRanks.map((p, i) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Link to={`/player/${p.id}`}>
                        <div className={`flex items-center gap-3 bg-card border rounded-xl p-3 transition-all hover:border-sapphire/40 ${
                          i === 0 ? 'border-sapphire/50 shadow-sapphire' : 'border-border'
                        }`}>
                          <RankBadge rank={i + 1} />
                          <Avatar name={p.name} photoURL={p.photoURL} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-white text-sm truncate">{p.name}</p>
                            <p className="text-xs text-white/40">
                              {p.bowling.wickets}W · {Math.floor(p.bowling.balls / 6)}.{p.bowling.balls % 6} ov · Best {p.bowling.bestFigures}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-display font-black text-lg text-sapphire-light">{p.bowling.economy}</p>
                            <p className="text-[10px] text-white/35">ECON</p>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* ── WHOLE STATS & MILESTONE RECORDS ── */}
            {tab === 'records' && (
              <div className="space-y-3">
                <p className="text-white/40 text-xs">
                  Season leaders across batting, bowling & milestones
                </p>
                {statLeaders.every(cat => cat.leaders.length === 0) ? (
                  <EmptyState text="No match records available yet." />
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {statLeaders.map(cat => (
                      <Card key={cat.key} animate={false} className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                            <span>{cat.emoji}</span> {cat.title}
                          </h3>
                          {cat.leaders[0] && (
                            <span className={`font-display font-black text-sm ${cat.accent}`}>
                              {cat.leaders[0].value}
                            </span>
                          )}
                        </div>

                        {cat.leaders.length === 0 ? (
                          <p className="text-white/30 text-xs">No records yet</p>
                        ) : (
                          <div className="space-y-1.5">
                            {cat.leaders.map((leader, idx) => (
                              <Link key={leader.id} to={`/player/${leader.id}`}>
                                <div className="flex items-center gap-2.5 rounded-xl bg-midnight-100/80 border border-border/50 px-3 py-2 hover:border-sapphire/40 transition-colors">
                                  <span className={`text-xs font-display font-bold w-5 ${
                                    idx === 0 ? cat.accent : 'text-white/40'
                                  }`}>
                                    #{idx + 1}
                                  </span>
                                  <Avatar name={leader.name} photoURL={leader.photoURL} size="xs" />
                                  <span className="text-xs text-white font-medium flex-1 truncate">
                                    {leader.name}
                                  </span>
                                  <span className={`text-xs font-display font-bold ${
                                    idx === 0 ? cat.accent : 'text-white/70'
                                  }`}>
                                    {leader.value}
                                  </span>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}

function EmptyState({ text }) {
  return (
    <div className="text-center py-12">
      <Trophy size={36} className="text-white/20 mx-auto mb-3" />
      <p className="text-white/40 text-sm">{text}</p>
    </div>
  )
}
