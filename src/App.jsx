import { useCallback, useState } from 'react'
import Lobby from './components/Lobby'
import GameShell from './components/GameShell'
import LeaderboardModal from './components/LeaderboardModal'
import ExperienceToggle from './components/ExperienceToggle'
import { getPlayer, setPlayer as savePlayer } from './lib/storage'
import { isMuted, toggleMute } from './lib/audio'
import { gameById } from './data/games'

// Navigation is plain React state (no router), so GitHub Pages never 404s on refresh.
export default function App() {
  const [screen, setScreen] = useState('lobby')
  const [player, setPlayerState] = useState(getPlayer)
  const [muted, setMutedState] = useState(isMuted)
  const [showBoard, setShowBoard] = useState(false)
  const [scoreVersion, setScoreVersion] = useState(0)

  const setPlayer = useCallback((name) => {
    setPlayerState(name)
    savePlayer(name)
  }, [])

  const onToggleMute = () => setMutedState(toggleMute())
  const bumpScores = useCallback(() => setScoreVersion((v) => v + 1), [])

  const game = screen !== 'lobby' ? gameById(screen) : null

  return (
    <div className="relative z-10 min-h-screen">
      <ExperienceToggle current="arcade" />
      {game ? (
        <GameShell
          key={game.id}
          game={game}
          player={player}
          muted={muted}
          onToggleMute={onToggleMute}
          onExit={() => setScreen('lobby')}
          onScoreSaved={bumpScores}
        />
      ) : (
        <Lobby
          player={player}
          setPlayer={setPlayer}
          muted={muted}
          onToggleMute={onToggleMute}
          onPlay={setScreen}
          onOpenBoard={() => setShowBoard(true)}
          scoreVersion={scoreVersion}
        />
      )}
      {showBoard && (
        <LeaderboardModal
          player={player}
          onClose={() => setShowBoard(false)}
          onReset={bumpScores}
        />
      )}
    </div>
  )
}
