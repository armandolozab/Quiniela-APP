import { useState, useEffect } from 'react'
import { collection, getDocs, doc, setDoc, getDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../firebase'
import { getFlagUrl, getCountryCode, countryList, getSpanishName } from '../utils/flags'
import { enrichMatch } from '../utils/matchFallback'
import Podium from './Podium'
import { calendarMatches } from '../utils/calendarData'

const phases = ['Jornada 1', 'Jornada 2', 'Jornada 3', 'Dieciseisavos de Final', 'Octavos de Final', 'Cuartos de Final', 'Semifinal', 'Final', 'Puntos Extra']

const phaseShortNames = {
  'Jornada 1': 'J1',
  'Jornada 2': 'J2',
  'Jornada 3': 'J3',
  'Dieciseisavos de Final': '16avos',
  'Octavos de Final': '8avos',
  'Cuartos de Final': '4tos',
  'Semifinal': 'Semis',
  'Final': 'Final'
};

const formatDateHeader = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00');
  const options = { weekday: 'long', day: 'numeric', month: 'short' };
  let formatted = d.toLocaleDateString('es-MX', options);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export default function UserPanel({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('leaderboard')
  const [selectedCalendarPhase, setSelectedCalendarPhase] = useState('Jornada 1')
  const [matches, setMatches] = useState([])
  const [selectedPhase, setSelectedPhase] = useState('Jornada 1')
  const [predictions, setPredictions] = useState({})
  const [leaderboard, setLeaderboard] = useState([])
  const [allPredictions, setAllPredictions] = useState([])
  const [users, setUsers] = useState([])
  
  // New State
  const [deadlines, setDeadlines] = useState({})
  const [extraPredictions, setExtraPredictions] = useState({ champion: '', runnerUp: '', thirdPlace: '', topScorer: '', topScoringTeam: '' })
  
  const [selectedLBPredictionPhase, setSelectedLBPredictionPhase] = useState('')
  const [selectedLBPredictionMatch, setSelectedLBPredictionMatch] = useState('')
  const [showRules, setShowRules] = useState(false)
  
  const [myAvatarUrl, setMyAvatarUrl] = useState(user.avatarUrl || null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  
  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    // Fetch Deadlines
    const deadSnap = await getDoc(doc(db, 'settings', 'deadlines'))
    if (deadSnap.exists()) setDeadlines(deadSnap.data())

    // Fetch Matches
    const matchesSnap = await getDocs(collection(db, 'matches'))
    const matchesData = matchesSnap.docs.map(d => enrichMatch({ id: d.id, ...d.data() }))
    matchesData.sort((a, b) => (a.order || 0) - (b.order || 0))
    setMatches(matchesData)
    
    // Fetch Standard Predictions
    const predsSnap = await getDocs(collection(db, 'predictions'))
    const predsData = predsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    setAllPredictions(predsData)
    
    const myPreds = predsData.filter(p => p.userId === user.id)
    const predMap = {}
    myPreds.forEach(p => {
      predMap[p.matchId] = { local: p.localScore, visitor: p.visitorScore }
    })
    setPredictions(predMap)
    
    // Fetch Extra Predictions
    const extraPredsSnap = await getDocs(collection(db, 'extraPredictions'))
    const extraPredsData = extraPredsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    const myExtra = extraPredsData.find(p => p.id === user.id)
    if (myExtra) setExtraPredictions(myExtra)
      
    // Fetch Extra Results
    let extraResults = {}
    const extraResSnap = await getDoc(doc(db, 'settings', 'extraResults'))
    if (extraResSnap.exists()) extraResults = extraResSnap.data()

    // Fetch Users
    const usersSnap = await getDocs(collection(db, 'users'))
    const usersData = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    setUsers(usersData)
    
    calculateLeaderboard(usersData, matchesData, predsData, extraPredsData, extraResults)
  }

  const calculateLeaderboard = (users, allMatches, allPreds, allExtraPreds, extraResults) => {
    const doublePointsRounds = ['Octavos de Final', 'Cuartos de Final', 'Semifinal', 'Final']
    
    const board = users.filter(u => u.role !== 'admin').map(u => {
      const pointsByPhase = { 'Puntos Extra': 0 }
      phases.forEach(ph => pointsByPhase[ph] = 0)
      
      let total = 0
      let exactCount = 0
      let resultCount = 0
      const userPreds = allPreds.filter(p => p.userId === u.id)
      
      // Calculate standard matches
      userPreds.forEach(pred => {
        const match = allMatches.find(m => m.id === pred.matchId)
        if (match && match.finished) {
          const isDouble = doublePointsRounds.includes(match.round)
          const ptsExact = isDouble ? 6 : 3
          const ptsResult = isDouble ? 2 : 1
          
          let earned = 0
          if (pred.localScore === match.localScore && pred.visitorScore === match.visitorScore) {
            earned = ptsExact
            exactCount++
          } else {
            const realDiff = match.localScore - match.visitorScore
            const predDiff = pred.localScore - pred.visitorScore
            if ((realDiff > 0 && predDiff > 0) || (realDiff < 0 && predDiff < 0) || (realDiff === 0 && predDiff === 0)) {
              earned = ptsResult
              resultCount++
            }
          }
          pointsByPhase[match.round] = (pointsByPhase[match.round] || 0) + earned
          total += earned
        }
      })
      
      // Calculate Extra Points
      const uExtra = allExtraPreds.find(p => p.id === u.id)
      let extraEarned = 0
      if (uExtra && extraResults) {
        if (extraResults.champion && uExtra.champion === extraResults.champion) extraEarned += 10
        if (extraResults.runnerUp && uExtra.runnerUp === extraResults.runnerUp) extraEarned += 10
        if (extraResults.thirdPlace && uExtra.thirdPlace === extraResults.thirdPlace) extraEarned += 10
        if (extraResults.topScorer && uExtra.topScorer?.toLowerCase().trim() === extraResults.topScorer?.toLowerCase().trim()) extraEarned += 10
        if (extraResults.topScoringTeam && uExtra.topScoringTeam === extraResults.topScoringTeam) extraEarned += 10
      }
      pointsByPhase['Puntos Extra'] = extraEarned
      total += extraEarned
      
      return { ...u, pointsByPhase, total, exactCount, resultCount }
    })
    
    board.sort((a, b) => b.total - a.total)
    setLeaderboard(board)
  }

  const isPhaseLocked = (phase) => {
    if (!deadlines[phase]) return false
    return new Date() > new Date(deadlines[phase])
  }

  const handlePredict = async (matchId, team, value) => {
    if (isPhaseLocked(selectedPhase)) {
      alert("El tiempo para modificar pronósticos de esta fase ha terminado.")
      return
    }
    
    let parsedVal = null
    if (value !== '') {
      parsedVal = Math.floor(Math.abs(Number(value)))
    }
    
    const current = predictions[matchId] || { local: null, visitor: null }
    const updated = { ...current, [team]: parsedVal }
    
    setPredictions(prev => ({ ...prev, [matchId]: updated }))
    
    if (updated.local !== null || updated.visitor !== null) {
      await setDoc(doc(db, 'predictions', `${user.id}_${matchId}`), {
        userId: user.id,
        matchId: matchId,
        localScore: updated.local,
        visitorScore: updated.visitor
      })
    }
  }

  const handleExtraPredict = async (field, value) => {
    if (isPhaseLocked('Puntos Extra')) {
      alert("El tiempo para modificar los Puntos Extra ha terminado.")
      return
    }
    const updated = { ...extraPredictions, [field]: value }
    setExtraPredictions(updated)
    await setDoc(doc(db, 'extraPredictions', user.id), updated)
  }

  const handleClearAllPredictions = async () => {
    if (!window.confirm("¿Seguro que quieres borrar TODOS tus resultados guardados hasta el momento? Esto no se puede deshacer.")) return
    try {
      const pSnap = await getDocs(query(collection(db, 'predictions'), where('userId', '==', user.id)))
      for (const p of pSnap.docs) await deleteDoc(doc(db, 'predictions', p.id))
      await deleteDoc(doc(db, 'extraPredictions', user.id))
      
      setPredictions({})
      setExtraPredictions({ champion: '', runnerUp: '', thirdPlace: '', topScorer: '', topScoringTeam: '' })
      alert("Todos tus resultados han sido borrados.")
      fetchData()
    } catch (e) {
      alert("Error al borrar: " + e.message)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingAvatar(true)
    try {
      const storageRef = ref(storage, `avatars/${user.id}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)
      
      await updateDoc(doc(db, 'users', user.id), { avatarUrl: url })
      setMyAvatarUrl(url)
      
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, avatarUrl: url } : u))
      
      const savedUser = JSON.parse(localStorage.getItem('quinielaUser') || '{}')
      savedUser.avatarUrl = url
      localStorage.setItem('quinielaUser', JSON.stringify(savedUser))
      
    } catch (err) {
      alert("Error subiendo foto: " + err.message)
    } finally {
      setUploadingAvatar(false)
    }
  }

  const renderFlag = (country) => {
    const url = getFlagUrl(country)
    return (
      <img 
        src={url} 
        alt={country} 
        className="flag" 
        onError={(e) => {
          const code = getCountryCode(country);
          if (code) {
            const stdCode = code.startsWith('gb-') ? 'gb' : code;
            e.target.src = `https://flagsapi.com/${stdCode.toUpperCase()}/flat/32.png`;
          } else {
            e.target.src = `https://flagcdn.com/32x24/un.png`;
          }
          e.target.onerror = null;
        }}
      />
    )
  }

  const getMissingCount = () => {
    if (selectedPhase === 'Puntos Extra') {
      let missing = 0
      if (!extraPredictions.champion) missing++
      if (!extraPredictions.runnerUp) missing++
      if (!extraPredictions.thirdPlace) missing++
      if (!extraPredictions.topScorer) missing++
      if (!extraPredictions.topScoringTeam) missing++
      return missing
    } else {
      const phaseMatches = matches.filter(m => m.round === selectedPhase)
      let missing = 0
      phaseMatches.forEach(m => {
        const p = predictions[m.id]
        if (!p || p.local == null || p.visitor == null || p.local === '' || p.visitor === '') {
          missing++
        }
      })
      return missing
    }
  }

  const missingCount = getMissingCount()

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="avatar-upload-label">
          <label title="Cambiar foto de perfil">
            {myAvatarUrl ? (
              <img src={myAvatarUrl} alt={user.name} className="avatar header-avatar" />
            ) : (
              <div className="avatar header-avatar">{user.name.charAt(0)}</div>
            )}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} disabled={uploadingAvatar} />
          </label>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ margin: 0 }}>Hola, {user.name}</h2>
            {uploadingAvatar && <span style={{ fontSize: '0.8rem', color: 'var(--secondary)' }}>Subiendo...</span>}
          </div>
        </div>
        <button onClick={onLogout} style={{ width: 'auto', padding: '0.5rem 1rem' }} className="secondary">Salir</button>
      </div>
      


      <nav>
        <button className={activeTab === 'predictions' ? 'active' : 'secondary'} onClick={() => setActiveTab('predictions')}>Mis Pronósticos</button>
        <button className={activeTab === 'calendar' ? 'active' : 'secondary'} onClick={() => setActiveTab('calendar')}>Calendario del Mundial</button>
        <button className={activeTab === 'leaderboard' ? 'active' : 'secondary'} onClick={() => setActiveTab('leaderboard')}>Tabla de Posiciones</button>
      </nav>

      <div className="action-buttons">
        <button onClick={() => setShowRules(true)} className="secondary" style={{ borderStyle: 'dashed' }}>📜 Reglas</button>
        <button onClick={() => {
          const paidCount = users.filter(u => u.paid).length;
          const link = paidCount >= 29 ? 'https://www.moneypool.mx/p/zrnzL4M' : 'https://www.moneypool.mx/p/JB4cBsA';
          window.open(link, '_blank');
        }} className="secondary" style={{ borderColor: '#00d2ff', color: '#00d2ff', borderStyle: 'dashed' }}>💸 Pago (Money Pool)</button>
      </div>

      {activeTab === 'predictions' && (
        <div className="card">
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem'}}>
            <p className="subtitle">Ingresa tus pronósticos. Los cambios se guardan automáticamente.</p>
            <button onClick={handleClearAllPredictions} style={{ width: 'auto', background: 'var(--accent)', color: 'white', padding: '0.5rem 1rem', fontSize: '0.8rem' }}>Borrar todos mis resultados</button>
          </div>
          
          <div style={{ marginTop: '1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Fase a pronosticar:</label>
              {missingCount > 0 ? (
                <span style={{ background: 'var(--accent)', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                  Faltan {missingCount} por llenar
                </span>
              ) : (
                <span style={{ background: 'var(--secondary)', color: 'var(--bg-dark)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                  ¡Todo lleno!
                </span>
              )}
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                width: '100%'
              }}>
                {[
                  { key: 'Jornada 1', label: 'J1' },
                  { key: 'Jornada 2', label: 'J2' },
                  { key: 'Jornada 3', label: 'J3' },
                  { key: 'Dieciseisavos de Final', label: '16avos' },
                ].map(ph => (
                  <button
                    key={ph.key}
                    onClick={() => setSelectedPhase(ph.key)}
                    className={selectedPhase === ph.key ? 'active' : 'secondary'}
                    style={{
                      padding: '0.5rem 0.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      borderRadius: '8px',
                      textTransform: 'none',
                      height: 'auto',
                      border: selectedPhase === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: selectedPhase === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                width: '100%'
              }}>
                {[
                  { key: 'Octavos de Final', label: '8avos' },
                  { key: 'Cuartos de Final', label: '4tos' },
                  { key: 'Semifinal', label: 'Semi' },
                  { key: 'Final', label: 'Final' }
                ].map(ph => (
                  <button
                    key={ph.key}
                    onClick={() => setSelectedPhase(ph.key)}
                    className={selectedPhase === ph.key ? 'active' : 'secondary'}
                    style={{
                      padding: '0.5rem 0.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      borderRadius: '8px',
                      textTransform: 'none',
                      height: 'auto',
                      border: selectedPhase === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: selectedPhase === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setSelectedPhase('Puntos Extra')}
                className={selectedPhase === 'Puntos Extra' ? 'active' : 'secondary'}
                style={{
                  width: '100%',
                  marginTop: '0.25rem',
                  padding: '0.6rem',
                  fontSize: '0.85rem',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  textTransform: 'none',
                  height: 'auto',
                  background: selectedPhase === 'Puntos Extra' ? 'var(--secondary)' : 'rgba(0, 255, 115, 0.05)',
                  color: selectedPhase === 'Puntos Extra' ? 'var(--bg-dark)' : 'var(--secondary)',
                  border: '1px dashed var(--secondary)',
                  boxShadow: selectedPhase === 'Puntos Extra' ? '0 0 12px rgba(0,255,115,0.3)' : 'none'
                }}
              >
                ✨ Puntos Extra
              </button>
            </div>
          </div>
          
          {deadlines[selectedPhase] && (
            <div style={{ marginBottom: '1rem', color: isPhaseLocked(selectedPhase) ? 'var(--accent)' : 'var(--secondary)', fontWeight: 'bold' }}>
              {isPhaseLocked(selectedPhase) ? '⚠️ Fase Cerrada. Ya no se permiten cambios.' : `⏳ Fecha límite: ${new Date(deadlines[selectedPhase]).toLocaleString()}`}
            </div>
          )}

          {selectedPhase === 'Puntos Extra' ? (
            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{color: 'var(--text-muted)'}}>Gana 10 puntos por cada acierto en esta sección especial.</p>
              
              <div>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: 'bold'}}>1. Campeón del Mundo</label>
                <select disabled={isPhaseLocked('Puntos Extra')} value={extraPredictions.champion || ''} onChange={e => handleExtraPredict('champion', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                  <option value="">Selecciona un país...</option>
                  {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                </select>
              </div>
              
              <div>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: 'bold'}}>2. Subcampeón</label>
                <select disabled={isPhaseLocked('Puntos Extra')} value={extraPredictions.runnerUp || ''} onChange={e => handleExtraPredict('runnerUp', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                  <option value="">Selecciona un país...</option>
                  {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                </select>
              </div>

              <div>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: 'bold'}}>3. Tercer Lugar</label>
                <select disabled={isPhaseLocked('Puntos Extra')} value={extraPredictions.thirdPlace || ''} onChange={e => handleExtraPredict('thirdPlace', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                  <option value="">Selecciona un país...</option>
                  {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                </select>
              </div>

              <div>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: 'bold'}}>4. Goleador del Torneo</label>
                <small style={{display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)'}}>Escribe solo el APELLIDO exacto (ej. Messi, Mbappe).</small>
                <input disabled={isPhaseLocked('Puntos Extra')} type="text" value={extraPredictions.topScorer || ''} onChange={e => handleExtraPredict('topScorer', e.target.value)} placeholder="Apellido del jugador" />
              </div>

              <div>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: 'bold'}}>5. País más goleador</label>
                <select disabled={isPhaseLocked('Puntos Extra')} value={extraPredictions.topScoringTeam || ''} onChange={e => handleExtraPredict('topScoringTeam', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                  <option value="">Selecciona un país...</option>
                  {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                </select>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: '2rem' }}>
              {(() => {
                const phaseMatches = matches.filter(m => m.round === selectedPhase);
                if (phaseMatches.length === 0) {
                  return <p style={{textAlign: 'center', color: 'var(--text-muted)'}}>No hay partidos en esta fase.</p>;
                }
                
                // Group by date
                const matchesByDate = {};
                phaseMatches.forEach(m => {
                  const d = m.date ? m.date.substring(0, 10) : 'Sin Fecha';
                  if (!matchesByDate[d]) {
                    matchesByDate[d] = [];
                  }
                  matchesByDate[d].push(m);
                });
                const sortedDates = Object.keys(matchesByDate).sort();

                return sortedDates.map(dateKey => {
                  const dateLabel = dateKey === 'Sin Fecha' ? 'Sin Fecha' : formatDateHeader(dateKey);
                  const dayMatches = matchesByDate[dateKey].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
                  return (
                    <div key={dateKey} style={{ marginBottom: '2.5rem' }}>
                      <h3 style={{
                        fontSize: '0.95rem',
                        color: 'var(--secondary)',
                        marginBottom: '1rem',
                        borderBottom: '1px solid rgba(0, 255, 115, 0.15)',
                        paddingBottom: '0.4rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        📅 {dateLabel}
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                        {dayMatches.map(m => {
                          const matchTime = m.date && m.date.includes('T') ? m.date.split('T')[1] : '';
                          return (
                            <div key={m.id} style={{ 
                              background: 'rgba(255, 255, 255, 0.02)', 
                              border: '1px solid rgba(255, 255, 255, 0.05)', 
                              borderRadius: '12px', 
                              padding: '0.75rem',
                              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                <span style={{ 
                                  background: 'rgba(82, 0, 255, 0.15)', 
                                  border: '1px solid rgba(82, 0, 255, 0.3)', 
                                  color: '#a78bfa', 
                                  padding: '0.15rem 0.4rem', 
                                  borderRadius: '4px', 
                                  fontWeight: 'bold' 
                                }}>
                                  {m.group || 'Fase Final'}
                                </span>
                                {matchTime && (
                                  <span style={{ fontWeight: 'bold', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                    ⏰ {matchTime} hrs
                                  </span>
                                )}
                              </div>
                              
                              <div className="match-row" style={{ marginBottom: 0 }}>
                                <div className="team">
                                  {renderFlag(m.local)}
                                  <span className="team-name">{getSpanishName(m.local)}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <input 
                                    type="number" 
                                    min="0"
                                    step="1"
                                    className="score-input"
                                    value={predictions[m.id]?.local ?? ''}
                                    onChange={(e) => handlePredict(m.id, 'local', e.target.value)}
                                    disabled={m.finished || isPhaseLocked(selectedPhase)}
                                    onKeyDown={(e) => { if(e.key === '.' || e.key === '-' || e.key === 'e') e.preventDefault() }}
                                  />
                                  <span className="vs">-</span>
                                  <input 
                                    type="number" 
                                    min="0"
                                    step="1"
                                    className="score-input"
                                    value={predictions[m.id]?.visitor ?? ''}
                                    onChange={(e) => handlePredict(m.id, 'visitor', e.target.value)}
                                    disabled={m.finished || isPhaseLocked(selectedPhase)}
                                    onKeyDown={(e) => { if(e.key === '.' || e.key === '-' || e.key === 'e') e.preventDefault() }}
                                  />
                                </div>
                                <div className="team">
                                  {renderFlag(m.visitor)}
                                  <span className="team-name">{getSpanishName(m.visitor)}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>
      )}

      {activeTab === 'calendar' && (
        <div className="card">
          <h2>Calendario del Mundial 2026</h2>
          <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Consulta las fechas, horarios y resultados oficiales en tiempo real.</p>
          
          <div style={{ marginTop: '1.25rem', marginBottom: '1.25rem' }}>
            <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '0.5rem', color: 'var(--secondary)', fontSize: '0.9rem' }}>Selecciona la Jornada / Fase:</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                width: '100%'
              }}>
                {[
                  { key: 'Jornada 1', label: 'J1' },
                  { key: 'Jornada 2', label: 'J2' },
                  { key: 'Jornada 3', label: 'J3' },
                  { key: 'Dieciseisavos de Final', label: '16avos' },
                ].map(ph => (
                  <button
                    type="button"
                    key={ph.key}
                    onClick={() => setSelectedCalendarPhase(ph.key)}
                    className={selectedCalendarPhase === ph.key ? 'active' : 'secondary'}
                    style={{
                      padding: '0.5rem 0.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      borderRadius: '8px',
                      textTransform: 'none',
                      height: 'auto',
                      border: selectedCalendarPhase === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: selectedCalendarPhase === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                width: '100%'
              }}>
                {[
                  { key: 'Octavos de Final', label: '8avos' },
                  { key: 'Cuartos de Final', label: '4tos' },
                  { key: 'Semifinal', label: 'Semi' },
                  { key: 'Final', label: 'Final' }
                ].map(ph => (
                  <button
                    type="button"
                    key={ph.key}
                    onClick={() => setSelectedCalendarPhase(ph.key)}
                    className={selectedCalendarPhase === ph.key ? 'active' : 'secondary'}
                    style={{
                      padding: '0.5rem 0.25rem',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      borderRadius: '8px',
                      textTransform: 'none',
                      height: 'auto',
                      border: selectedCalendarPhase === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: selectedCalendarPhase === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {(() => {
              const calPhaseMatches = calendarMatches.filter(m => m.round === selectedCalendarPhase);
              if (calPhaseMatches.length === 0) {
                return <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>No hay partidos programados en esta fase.</p>;
              }
              
              const findRealMatch = (calMatch) => {
                if (calMatch.local === "TBD" || calMatch.visitor === "TBD") {
                  const realPhaseMatches = matches.filter(x => x.round === calMatch.round);
                  const calPhaseMatchesForRound = calendarMatches.filter(x => x.round === calMatch.round);
                  const calIdx = calPhaseMatchesForRound.findIndex(x => x.id === calMatch.id);
                  if (calIdx !== -1 && realPhaseMatches[calIdx]) {
                    return realPhaseMatches[calIdx];
                  }
                  return null;
                }
                
                const localCode = getCountryCode(calMatch.local);
                const visitorCode = getCountryCode(calMatch.visitor);
                
                return matches.find(m => {
                  const dbLocalCode = getCountryCode(m.local);
                  const dbVisitorCode = getCountryCode(m.visitor);
                  return m.round === calMatch.round && (
                    (localCode === dbLocalCode && visitorCode === dbVisitorCode) ||
                    (localCode === dbVisitorCode && visitorCode === dbLocalCode)
                  );
                });
              };

              // Group by date
              const matchesByDate = {};
              calPhaseMatches.forEach(m => {
                const d = m.date || 'Sin Fecha';
                if (!matchesByDate[d]) {
                  matchesByDate[d] = [];
                }
                matchesByDate[d].push(m);
              });
              const sortedDates = Object.keys(matchesByDate).sort();

              return sortedDates.map(dateKey => {
                const dateLabel = dateKey === 'Sin Fecha' ? 'Sin Fecha' : formatDateHeader(dateKey);
                const dayMatches = matchesByDate[dateKey].sort((a, b) => a.time.localeCompare(b.time));
                return (
                  <div key={dateKey} style={{ marginBottom: '0.5rem' }}>
                    <h3 style={{
                      fontSize: '0.95rem',
                      color: 'var(--secondary)',
                      marginBottom: '0.8rem',
                      borderBottom: '1px solid rgba(0, 255, 115, 0.15)',
                      paddingBottom: '0.4rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      📅 {dateLabel}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {dayMatches.map(calMatch => {
                        const realMatch = findRealMatch(calMatch);
                        const localName = realMatch ? getSpanishName(realMatch.local) : calMatch.local;
                        const visitorName = realMatch ? getSpanishName(realMatch.visitor) : calMatch.visitor;
                        
                        const finished = realMatch ? (realMatch.finished || (realMatch.localScore !== null && realMatch.visitorScore !== null)) : false;
                        const localScore = realMatch ? realMatch.localScore : null;
                        const visitorScore = realMatch ? realMatch.visitorScore : null;

                        return (
                          <div key={calMatch.id} style={{
                            background: 'var(--bg-card)',
                            border: '1px solid rgba(255, 255, 255, 0.05)',
                            borderRadius: '12px',
                            padding: '0.75rem 1rem',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}>
                            <div className="match-row" style={{ marginBottom: 0 }}>
                              <div className="team">
                                {renderFlag(localName)}
                                <span className="team-name" style={{ fontSize: '0.95rem' }}>{getSpanishName(localName)}</span>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '80px', justifyContent: 'center' }}>
                                {finished ? (
                                  <div style={{
                                    background: 'rgba(34, 197, 94, 0.15)',
                                    color: '#4ade80',
                                    border: '1px solid rgba(34, 197, 94, 0.3)',
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '6px',
                                    fontWeight: '900',
                                    fontSize: '0.95rem'
                                  }}>
                                    {localScore} - {visitorScore}
                                  </div>
                                ) : (
                                  <div style={{
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    color: 'var(--secondary)',
                                    border: '1px solid rgba(0, 255, 115, 0.25)',
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '6px',
                                    fontWeight: 'bold',
                                    fontSize: '0.85rem'
                                  }}>
                                    {calMatch.time}
                                  </div>
                                )}
                                <span style={{ fontSize: '0.6rem', color: finished ? '#4ade80' : 'var(--text-muted)', marginTop: '0.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  {finished ? 'Finalizado' : 'Próximamente'}
                                </span>
                              </div>

                              <div className="team">
                                {renderFlag(visitorName)}
                                <span className="team-name" style={{ fontSize: '0.95rem' }}>{getSpanishName(visitorName)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="card" style={{ padding: '1.5rem 0' }}>
          <div style={{ padding: '0 1.5rem', marginBottom: '1rem' }}>
            <h2>Tabla de Posiciones</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0 0', fontSize: '0.95rem' }}>
              👥 {users.filter(u => u.role !== 'admin').length} Participantes | ✅ {users.filter(u => u.paid).length} Pagos Confirmados
            </p>
          </div>
          
          <Podium leaderboard={leaderboard} users={users} />
          
          <div style={{ padding: '0 1.5rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Ver Pronósticos:</span>
            <select value={selectedLBPredictionPhase} onChange={(e) => {setSelectedLBPredictionPhase(e.target.value); setSelectedLBPredictionMatch('')}} style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)'}}>
              <option value="">-- Fase --</option>
              {phases.filter(p => p !== 'Puntos Extra').map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            {selectedLBPredictionPhase && (
              <select value={selectedLBPredictionMatch} onChange={(e) => setSelectedLBPredictionMatch(e.target.value)} style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)'}}>
                <option value="">-- Partido --</option>
                {matches.filter(m => m.round === selectedLBPredictionPhase).map(m => <option key={m.id} value={m.id}>{getSpanishName(m.local)} vs {getSpanishName(m.visitor)}</option>)}
              </select>
            )}
            {selectedLBPredictionMatch && (
              <div style={{ marginLeft: '1rem', padding: '0.4rem 0.8rem', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', border: '1px solid var(--secondary)', color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--secondary)', marginRight: '0.5rem' }}>Resultado Oficial:</span>
                {(() => {
                  const m = matches.find(match => match.id === selectedLBPredictionMatch);
                  if (m && m.finished) return `${m.localScore} - ${m.visitorScore}`;
                  return 'Pendiente';
                })()}
              </div>
            )}
          </div>
          
          <div className="table-responsive" style={{ marginTop: '1.5rem' }}>
            <table>
              <thead>
                <tr>
                  <th className="col-sticky col-user" style={{textAlign: 'left', paddingLeft: '1.5rem', zIndex: 4}}># Usuario</th>
                  {selectedLBPredictionMatch && <th className="col-sticky col-prediction">P. Partido</th>}
                  <th className="col-sticky col-total" style={{ left: selectedLBPredictionMatch ? '265px' : '170px' }}>Total</th>
                  <th># Part 3p</th>
                  <th># Part 1p</th>
                  {phases.map(p => <th key={p}>{p.replace(' de Final', '')}</th>)}
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((u, index) => (
                  <tr key={u.id}>
                    <td className="user-cell col-sticky col-user" style={{paddingLeft: '1.5rem', zIndex: 3}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>
                        <span style={{ marginRight: '0.5rem', minWidth: '1.5rem' }}>{index + 1}.</span>
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={u.name} className="avatar table-avatar" />
                        ) : (
                          <div className="avatar table-avatar">{u.name.charAt(0)}</div>
                        )}
                        <span>{u.name}</span>
                      </div>
                    </td>
                    {selectedLBPredictionMatch && (
                      <td className="col-sticky col-prediction" style={{fontWeight: 'bold', zIndex: 3, borderRight: '1px solid rgba(255,255,255,0.05)'}}>
                        {(() => {
                          if (!isPhaseLocked(selectedLBPredictionPhase)) return <span style={{color: 'var(--accent)'}}>🔒 Oculto</span>;
                          const p = allPredictions.find(pr => pr.userId === u.id && pr.matchId === selectedLBPredictionMatch);
                          if (!p || p.localScore === null || p.visitorScore === null) return <span style={{color: 'gray'}}>N/A</span>;
                          
                          const m = matches.find(match => match.id === selectedLBPredictionMatch);
                          let color = '#3b82f6'; // Azul: No ha terminado o sin marcador
                          if (m && m.finished) {
                            if (p.localScore === m.localScore && p.visitorScore === m.visitorScore) {
                              color = '#22c55e'; // Verde: Exacto
                            } else {
                              const realDiff = m.localScore - m.visitorScore;
                              const predDiff = p.localScore - p.visitorScore;
                              if ((realDiff > 0 && predDiff > 0) || (realDiff < 0 && predDiff < 0) || (realDiff === 0 && predDiff === 0)) {
                                color = '#eab308'; // Amarillo: Ganador o empate
                              } else {
                                color = '#ef4444'; // Rojo: Falló todo
                              }
                            }
                          }
                          return <span style={{ color, padding: '0.2rem 0.5rem', background: 'rgba(0,0,0,0.3)', borderRadius: '4px' }}>{p.localScore} - {p.visitorScore}</span>;
                        })()}
                      </td>
                    )}
                    <td className="total-pts col-sticky col-total" style={{ left: selectedLBPredictionMatch ? '265px' : '170px', zIndex: 3, borderRight: '1px solid rgba(255,255,255,0.1)' }}>{u.total}</td>
                    <td style={{textAlign: 'center'}}>{u.exactCount}</td>
                    <td style={{textAlign: 'center'}}>{u.resultCount}</td>
                    {phases.map(p => <td key={p}>{u.pointsByPhase[p]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showRules && (
        <div className="modal-overlay" onClick={() => setShowRules(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowRules(false)}>✕</button>
            <h2 style={{ color: 'var(--secondary)', marginBottom: '1rem' }}>Reglas de la Quiniela</h2>
            <ul className="rules-list" style={{ marginLeft: '1.5rem' }}>
              <li><strong>1.</strong> El costo de participación a la quiniela es de $500 pesos. El pago se tiene que realizar antes del inicio del primer partido del Mundial vía Money Pool (el link está en la sección pagos).</li>
              <li><strong>2.</strong> Lo recaudado se repartirá de la siguiente manera:
                <ul>
                  <li>1er lugar - 50%</li>
                  <li>2do lugar - 25%</li>
                  <li>3er lugar - 15%</li>
                  <li>Administración - 10%</li>
                </ul>
              </li>
              <li><strong>3.</strong> El tiempo límite para cargar los resultados es previo al primer partido de cada Jornada (Fecha 1, Fecha 2, Fecha 3, Dieciseisavos, Octavos, Cuartos, Semifinal y Final). Al inicio de cada jornada se bloqueará el poder cargar resultados.</li>
              <li><strong>4.</strong> Sistema de Puntaje:
                <ul>
                  <li>Si le atinas al marcador exacto equivale a <strong>3 puntos</strong>.</li>
                  <li>Si le atinas al Ganador o Empate (no marcador exacto) equivale a <strong>1 punto</strong>.</li>
                  <li>Si no le atinas a nada equivale a <strong>0 puntos</strong>.</li>
                </ul>
              </li>
              <li><strong>5.</strong> Los puntos a partir de octavos de final serán <strong>puntos dobles</strong>, para bien o para mal.</li>
              <li><strong>6.</strong> Hay 5 comodines que hay que llenar antes del comienzo del mundial, que al atinarle te otorgan <strong>10 puntos extra</strong> cada uno:
                <ul>
                  <li>Campeón</li>
                  <li>Subcampeón</li>
                  <li>Tercer Lugar</li>
                  <li>Equipo más Goleador</li>
                  <li>Campeón Goleador</li>
                </ul>
              </li>
              <li><strong>7.</strong> En caso de empate, el primer criterio de desempate es quien le atinó a más puntos extras. Si aún sigue el empate, el que haya atinado a más marcadores exactos. En caso de seguir el empate, los premios se dividen.</li>
            </ul>
            <div style={{ marginTop: '2rem', textAlign: 'center' }}>
              <button onClick={() => setShowRules(false)}>Entendido</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
