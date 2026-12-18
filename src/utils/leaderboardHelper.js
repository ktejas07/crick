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

    // Sample-size confidence (full weight after 12 balls / 2 overs)
    const batConfidence = Math.min(1, agg.batting.balls / 12)
    const bowlConfidence = Math.min(1, agg.bowling.balls / 12)

    const dismissals = Math.max(1, agg.batting.innings - agg.batting.notOuts)
    const batAvgNum = agg.batting.innings > 0 ? agg.batting.runs / dismissals : 0

    // Composite batting score: runs + average + confidence-weighted SR + milestones + innings
    const battingScore = agg.batting.balls > 0
      ? Number((
          agg.batting.runs * 1.5 +
          batAvgNum * 1.5 +
          (srNum / 10) * batConfidence +
          agg.batting.innings * 3 +
          fifties * 12 +
          thirties * 5 +
          agg.batting.sixes * 2 +
          agg.batting.fours
        ).toFixed(1))
      : 0

    // Composite bowling score: wickets + confidence-weighted economy + spells + maidens + 3W hauls
    const bowlingScore = agg.bowling.balls > 0
      ? Number((
          agg.bowling.wickets * 25 +
          Math.max(0, 12 - econNum) * 4 * bowlConfidence +
          agg.bowling.innings * 4 +
          agg.bowling.maidens * 10 +
          threeWickets * 15
        ).toFixed(1))
      : 0

    // All-rounder score: rewards players who contribute with BOTH bat and ball
    const hasBat = agg.batting.balls > 0
    const hasBowl = agg.bowling.balls > 0
    const allRounderScore =
      (hasBat && hasBowl ? 1000 : 0) +
      (rating || 0) * 10 +
      battingScore * 0.5 +
      bowlingScore * 0.5

    return {
      id: player.id,
      name: player.name || 'Player',
      photoURL: player.photoURL || '',
      totalMatches: agg.totalMatches,
      rating,
      battingScore,
      bowlingScore,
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
      if (b.battingScore !== a.battingScore) return b.battingScore - a.battingScore
      if (b.batting.runs !== a.batting.runs) return b.batting.runs - a.batting.runs
      return b.batting.srNum - a.batting.srNum
    })
}

export function getBowlingRankings(entries) {
  return entries
    .filter(e => e.bowling.balls > 0)
    .sort((a, b) => {
      if (b.bowlingScore !== a.bowlingScore) return b.bowlingScore - a.bowlingScore
      if (b.bowling.wickets !== a.bowling.wickets) return b.bowling.wickets - a.bowling.wickets
      return a.bowling.econNum - b.bowling.econNum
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
      leaders: topBy(
        entries.some(e => e.batting.balls >= 6)
          ? entries.filter(e => e.batting.balls >= 6)
          : entries,
        e => e.batting.srNum,
        e => `${e.batting.strikeRate}`,
      ),
    },
    {
      key: 'economy',
      title: 'Best Economy',
      emoji: '🛡️',
      accent: 'text-success',
      leaders: topBy(
        entries.some(e => e.bowling.balls >= 6)
          ? entries.filter(e => e.bowling.balls >= 6)
          : entries.filter(e => e.bowling.balls > 0),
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
