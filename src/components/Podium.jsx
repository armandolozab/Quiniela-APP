import { useMemo } from 'react'

export default function Podium({ leaderboard, users }) {
  const paidCount = useMemo(() => users.filter(u => u.paid).length, [users])
  const totalPool = paidCount * 500
  
  if (!leaderboard || leaderboard.length === 0) return null

  const first = leaderboard[0]
  const second = leaderboard[1]
  const third = leaderboard[2]

  const firstPrize = totalPool * 0.5
  const secondPrize = totalPool * 0.25
  const thirdPrize = totalPool * 0.15

  const renderAvatar = (user) => {
    if (!user || user.total === 0) {
      return (
        <div className="avatar podium-avatar" style={{ 
          backgroundColor: 'rgba(255, 255, 255, 0.02)', 
          color: 'var(--text-muted)', 
          border: '2px dashed rgba(255, 255, 255, 0.15)',
          boxShadow: 'none'
        }}>
          👤
        </div>
      )
    }
    if (user.avatarUrl) {
      return <img src={user.avatarUrl} alt={user.name} className="avatar podium-avatar" />
    }
    return <div className="avatar podium-avatar">{user.name.charAt(0)}</div>
  }

  return (
    <div className="podium-container">
      <div className="podium-display">
        {second && (
          <div className="podium-item second-place">
            {renderAvatar(second)}
            <div className="podium-medal">🥈</div>
            <div className="podium-name">{second.total > 0 ? second.name : '-'}</div>
            <div className="podium-prize">${secondPrize.toLocaleString()}</div>
            <div className="podium-step">2</div>
          </div>
        )}
        
        {first && (
          <div className="podium-item first-place">
            {renderAvatar(first)}
            <div className="podium-medal">🥇</div>
            <div className="podium-name">{first.total > 0 ? first.name : '-'}</div>
            <div className="podium-prize">${firstPrize.toLocaleString()}</div>
            <div className="podium-step">1</div>
          </div>
        )}

        {third && (
          <div className="podium-item third-place">
            {renderAvatar(third)}
            <div className="podium-medal">🥉</div>
            <div className="podium-name">{third.total > 0 ? third.name : '-'}</div>
            <div className="podium-prize">${thirdPrize.toLocaleString()}</div>
            <div className="podium-step">3</div>
          </div>
        )}
      </div>
    </div>
  )
}

