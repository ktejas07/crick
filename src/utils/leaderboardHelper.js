import { aggregatePlayerStats, getPlayerMatchStats } from './statsHelper'
import { getPlayerRating } from './playerRating'

/**
 * Compute per-player aggregated stats + milestone counts from matches.
 */
export function buildLeaderboardData(players = [], matches = []) {
  return players.map(player => {
    const matchStats = getPlayerMatchStats(matches, player.id, true)
    const agg = aggregatePlayerStats(matchStats)

    let thirties = 0
    let fifties = 0
    let hundreds = 0
    let threeWickets = 0

    for (const ms of matchStats) {
      const runs = ms.batting?.runs || 0
      if (runs >= 100) hundreds += 1
      else if (runs >= 50) fifties += 1
      else if (runs >= 30) thirties += 1

      if ((ms.bowling?.wickets || 0) >= 3) threeWickets += 1
    }

    const srNum = agg.batting.balls > 0 ? Number(agg.batting.strikeRate) : 0
    const econNum = agg.bowling.balls > 0 ? Number(agg.bowling.economy) : Infinity
    const rating = getPlayerRating(agg)

    // All-rounder score: rewards players who contribute with BOTH bat and ball
    const hasBat = agg.batting.balls > 0
    const hasBowl = agg.bowling.balls > 0
    const allRounderScore =
      (hasBat && hasBowl ? 1000 : 0) +
      (rating || 0) * 10 +
      agg.batting.runs * 0.25 +
      agg.bowling.wickets * 8

    return {
      id: player.id,
      name: player.name || 'Player',
      photoURL: player.photoURL || '',
      totalMatches: agg.totalMatches,
      rating,
      allRounderScore,
      batting: {
        ...agg.batting,
        srNum,
        thirties,
        fifties,
        hundreds,
      },
      bowling: {
        ...agg.bowling,
        econNum,
        threeWickets,
      },
    }
  })
}

export function getAllRounderRankings(entries) {
  return entries
    .filter(e => e.batting.balls > 0 || e.bowling.balls > 0)
    .sort((a, b) => {
      const aBoth = a.batting.balls > 0 && a.bowling.balls > 0 ? 1 : 0
      const bBoth = b.batting.balls > 0 && b.bowling.balls > 0 ? 1 : 0
      if (bBoth !== aBoth) return bBoth - aBoth
      if (b.allRounderScore !== a.allRounderScore) return b.allRounderScore - a.allRounderScore
      return b.batting.runs - a.batting.runs
    })
}

export function getBattingRankings(entries) {
  return entries
    .filter(e => e.batting.balls > 0)
    .sort((a, b) => {
      if (b.batting.srNum !== a.batting.srNum) return b.batting.srNum - a.batting.srNum
      return b.batting.runs - a.batting.runs
    })
}

export function getBowlingRankings(entries) {
  return entries
    .filter(e => e.bowling.balls > 0)
    .sort((a, b) => {
      if (a.bowling.econNum !== b.bowling.econNum) return a.bowling.econNum - b.bowling.econNum
      return b.bowling.wickets - a.bowling.wickets
    })
}

export function getStatLeaders(entries) {
  const topBy = (list, getter, formatter, desc = true) => {
    const valid = list.filter(item => {
      const val = getter(item)
      return Number.isFinite(val) && val > 0
    })
    if (valid.length === 0) return []
    return [...valid]
      .sort((a, b) => (desc ? getter(b) - getter(a) : getter(a) - getter(b)))
      .slice(0, 5)
      .map(item => ({
        id: item.id,
        name: item.name,
        photoURL: item.photoURL,
        value: formatter(item),
      }))
  }

  return [
    {
      key: 'runs',
      title: 'Most Runs',
      emoji: '🧡',
      accent: 'text-gold',
      leaders: topBy(entries, e => e.batting.runs, e => `${e.batting.runs} runs`),
    },
    {
      key: 'wickets',
      title: 'Most Wickets',
      emoji: '🎯',
      accent: 'text-danger',
      leaders: topBy(entries, e => e.bowling.wickets, e => `${e.bowling.wickets} wkts`),
    },
    {
      key: 'sixes',
      title: 'Most Sixes',
      emoji: '💥',
      accent: 'text-gold-bright',
      leaders: topBy(entries, e => e.batting.sixes, e => `${e.batting.sixes} × 6s`),
    },
    {
      key: 'fours',
      title: 'Most Fours',
      emoji: '⚡',
      accent: 'text-sapphire-light',
      leaders: topBy(entries, e => e.batting.fours, e => `${e.batting.fours} × 4s`),
    },
    {
      key: 'fifties',
      title: 'Most Half Centuries (50s)',
      emoji: '💯',
      accent: 'text-gold',
      leaders: topBy(entries, e => e.batting.fifties, e => `${e.batting.fifties} × 50s`),
    },
    {
      key: 'thirties',
      title: 'Most 30+ Scores',
      emoji: '🔥',
      accent: 'text-amber-300',
      leaders: topBy(entries, e => e.batting.thirties + e.batting.fifties + e.batting.hundreds, e => `${e.batting.thirties + e.batting.fifties + e.batting.hundreds}`),
    },
    {
      key: 'highScore',
      title: 'Highest Score',
      emoji: '🏆',
      accent: 'text-gold-bright',
      leaders: topBy(entries, e => e.batting.highScore, e => `${e.batting.highScore}`),
    },
    {
      key: 'strikeRate',
      title: 'Best Strike Rate',
      emoji: '🚀',
      accent: 'text-sapphire-light',
      leaders: topBy(entries, e => e.batting.srNum, e => `${e.batting.strikeRate}`),
    },
    {
      key: 'economy',
      title: 'Best Economy',
      emoji: '🛡️',
      accent: 'text-success',
      leaders: topBy(
        entries.filter(e => e.bowling.balls > 0),
        e => e.bowling.econNum === 0 ? 0.0001 : e.bowling.econNum,
        e => `${e.bowling.economy}`,
        false,
      ),
    },
    {
      key: 'maidens',
      title: 'Most Maidens',
      emoji: '🧹',
      accent: 'text-success',
      leaders: topBy(entries, e => e.bowling.maidens, e => `${e.bowling.maidens}`),
    },
  ]
}
