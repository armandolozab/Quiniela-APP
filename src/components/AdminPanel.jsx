import { useState, useEffect } from 'react'
import { collection, getDocs, addDoc, doc, updateDoc, setDoc, getDoc, deleteDoc, query, where } from 'firebase/firestore'
import { db } from '../firebase'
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

export default function AdminPanel({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('matches')
  const [selectedCalendarPhase, setSelectedCalendarPhase] = useState('Jornada 1')
  const [users, setUsers] = useState([])
  const [matches, setMatches] = useState([])
  const [newUserName, setNewUserName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newMatch, setNewMatch] = useState({ local: '', visitor: '', round: 'Jornada 1', group: '', date: '' })
  const [adminPassword, setAdminPassword] = useState('')
  const [marcadoresPassword, setMarcadoresPassword] = useState('')
  
  // Registration Requests State
  const [registrationRequests, setRegistrationRequests] = useState([])
  
  // New States for Leaderboard & Extras
  const [leaderboard, setLeaderboard] = useState([])
  const [predictions, setPredictions] = useState([])
  const [extraPredictions, setExtraPredictions] = useState([])
  const [deadlines, setDeadlines] = useState({})
  const [extraResults, setExtraResults] = useState({ champion: '', runnerUp: '', thirdPlace: '', topScorer: '', topScoringTeam: '' })
  
  const [selectedLeaderboardPhase, setSelectedLeaderboardPhase] = useState('Jornada 1')
  const [selectedLBPredictionPhase, setSelectedLBPredictionPhase] = useState('')
  const [selectedLBPredictionMatch, setSelectedLBPredictionMatch] = useState('')
  
  const isPhaseLocked = (phase) => {
    if (!deadlines[phase]) return false
    return new Date() > new Date(deadlines[phase])
  }

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Users
      const uSnap = await getDocs(collection(db, 'users'))
      const uData = uSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setUsers(uData)
      
      // Matches
      const mSnap = await getDocs(collection(db, 'matches'))
      const mData = mSnap.docs.map(doc => enrichMatch({ id: doc.id, ...doc.data() }))
      mData.sort((a, b) => (a.order || 0) - (b.order || 0))
      setMatches(mData)
      
      // Registration Requests
      const reqSnap = await getDocs(collection(db, 'registrationRequests'))
      const reqData = reqSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      reqData.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      setRegistrationRequests(reqData)
      
      // Settings: Deadlines
      const dSnap = await getDoc(doc(db, 'settings', 'deadlines'))
      if (dSnap.exists()) setDeadlines(dSnap.data())
        
      // Settings: Extra Results
      const eSnap = await getDoc(doc(db, 'settings', 'extraResults'))
      if (eSnap.exists()) setExtraResults(eSnap.data())
        
      // Settings: Admin Password
      const aSnap = await getDoc(doc(db, 'settings', 'admin'))
      if (aSnap.exists() && aSnap.data().password) {
        setAdminPassword(aSnap.data().password)
      } else {
        setAdminPassword('ADMIN2026') // fallback visual
      }

      // Settings: Marcadores Password
      const mrcSnap = await getDoc(doc(db, 'settings', 'marcadores'))
      if (mrcSnap.exists() && mrcSnap.data().password) {
        setMarcadoresPassword(mrcSnap.data().password)
      } else {
        setMarcadoresPassword('MARCADORES2026') // fallback visual
      }
        
      // Predictions
      const pSnap = await getDocs(collection(db, 'predictions'))
      const pData = pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setPredictions(pData)
      
      // Extra Predictions
      const epSnap = await getDocs(collection(db, 'extraPredictions'))
      const epData = epSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setExtraPredictions(epData)
      
      calculateLeaderboard(uData, mData, pData, epData, eSnap.exists() ? eSnap.data() : null)
      
    } catch (e) {
      console.error(e)
    }
  }

  const calculateLeaderboard = (usersData, matchesData, predsData, extraPredsData, eResults) => {
    const doublePointsRounds = ['Octavos de Final', 'Cuartos de Final', 'Semifinal', 'Final']
    
    const board = usersData.filter(u => u.role !== 'admin').map(u => {
      const pointsByPhase = { 'Puntos Extra': 0 }
      phases.forEach(ph => pointsByPhase[ph] = 0)
      let total = 0
      let exactCount = 0
      let resultCount = 0
      
      const userPreds = predsData.filter(p => p.userId === u.id)
      
      userPreds.forEach(pred => {
        const match = matchesData.find(m => m.id === pred.matchId)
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
          pointsByPhase[match.round] += earned
          total += earned
        }
      })
      
      // Extra Points
      const uExtra = extraPredsData.find(p => p.id === u.id)
      let extraEarned = 0
      if (uExtra && eResults) {
        if (eResults.champion && uExtra.champion === eResults.champion) extraEarned += 10
        if (eResults.runnerUp && uExtra.runnerUp === eResults.runnerUp) extraEarned += 10
        if (eResults.thirdPlace && uExtra.thirdPlace === eResults.thirdPlace) extraEarned += 10
        if (eResults.topScorer && uExtra.topScorer?.toLowerCase().trim() === eResults.topScorer?.toLowerCase().trim()) extraEarned += 10
        if (eResults.topScoringTeam && uExtra.topScoringTeam === eResults.topScoringTeam) extraEarned += 10
      }
      pointsByPhase['Puntos Extra'] = extraEarned
      total += extraEarned
      
      return { ...u, pointsByPhase, total, exactCount, resultCount }
    })
    
    board.sort((a, b) => b.total - a.total)
    setLeaderboard(board)
  }

  // Determine missing predictions for a given user in a given phase
  const getMissingCount = (userId, phase) => {
    if (phase === 'Puntos Extra') {
      const uExtra = extraPredictions.find(p => p.id === userId)
      if (!uExtra) return 5 // Missing all 5
      let missing = 0
      if (!uExtra.champion) missing++
      if (!uExtra.runnerUp) missing++
      if (!uExtra.thirdPlace) missing++
      if (!uExtra.topScorer) missing++
      if (!uExtra.topScoringTeam) missing++
      return missing
    } else {
      const phaseMatches = matches.filter(m => m.round === phase)
      const userPreds = predictions.filter(p => p.userId === userId)
      let missing = 0
      phaseMatches.forEach(m => {
        const p = userPreds.find(pred => pred.matchId === m.id)
        if (!p || p.localScore === null || p.visitorScore === null) {
          missing++
        }
      })
      return missing
    }
  }

  const handleSaveDeadline = async (phase) => {
    try {
      await setDoc(doc(db, 'settings', 'deadlines'), deadlines)
      alert(`Fecha límite para ${phase} guardada correctamente`)
    } catch (e) {
      alert("Error: " + e.message)
    }
  }

  const handleSaveExtraResult = async (field, value) => {
    try {
      const newResults = { ...extraResults, [field]: value }
      setExtraResults(newResults)
      await setDoc(doc(db, 'settings', 'extraResults'), newResults)
    } catch (e) {
      alert("Error: " + e.message)
    }
  }

  const handleSaveAdminPassword = async () => {
    if (!adminPassword.trim()) return
    try {
      await setDoc(doc(db, 'settings', 'admin'), { password: adminPassword.trim() })
      alert("Clave de administrador actualizada correctamente")
    } catch (e) {
      alert("Error: " + e.message)
    }
  }

  const handleSaveMarcadoresPassword = async () => {
    if (!marcadoresPassword.trim()) return
    try {
      await setDoc(doc(db, 'settings', 'marcadores'), { password: marcadoresPassword.trim() })
      alert("Clave de marcadores actualizada correctamente")
    } catch (e) {
      alert("Error: " + e.message)
    }
  }

  const handleLoadInitialMatches = async () => {
    if (!window.confirm("¿Seguro que quieres cargar y sincronizar los partidos precargados? Esto actualizará las fechas y horas existentes sin borrar predicciones.")) return;
    
    let existingDocs = [];
    try {
      const existing = await getDocs(collection(db, 'matches'));
      existingDocs = existing.docs;
    } catch(e) { console.error(e); }

    const M = (local, visitor, round, group, date) => ({ local, visitor, round, group, date });
    const initialMatches = [
      // JORNADA 1
      M("Mexico", "South Africa", "Jornada 1", "Grupo A", "2026-06-11T13:00"),
      M("South Korea", "Czechia", "Jornada 1", "Grupo A", "2026-06-11T20:00"),
      M("Canada", "Bosnia", "Jornada 1", "Grupo B", "2026-06-12T13:00"),
      M("United States", "Paraguay", "Jornada 1", "Grupo D", "2026-06-12T19:00"),
      M("Qatar", "Switzerland", "Jornada 1", "Grupo B", "2026-06-13T13:00"),
      M("Haiti", "Scotland", "Jornada 1", "Grupo C", "2026-06-13T19:00"),
      M("Brazil", "Morocco", "Jornada 1", "Grupo C", "2026-06-13T16:00"),
      M("Australia", "Turkey", "Jornada 1", "Grupo D", "2026-06-13T21:00"),
      M("Ivory Coast", "Ecuador", "Jornada 1", "Grupo E", "2026-06-14T17:00"),
      M("Germany", "Curacao", "Jornada 1", "Grupo E", "2026-06-14T11:00"),
      M("Netherlands", "Japan", "Jornada 1", "Grupo F", "2026-06-14T14:00"),
      M("Sweden", "Tunisia", "Jornada 1", "Grupo F", "2026-06-14T20:00"),
      M("Saudi Arabia", "Uruguay", "Jornada 1", "Grupo G", "2026-06-15T16:00"),
      M("Spain", "Cape Verde", "Jornada 1", "Grupo G", "2026-06-15T22:00"),
      M("Iran", "New Zealand", "Jornada 1", "Grupo H", "2026-06-15T19:00"),
      M("Belgium", "Egypt", "Jornada 1", "Grupo H", "2026-06-15T13:00"),
      M("France", "Senegal", "Jornada 1", "Grupo I", "2026-06-16T13:00"),
      M("Iraq", "Norway", "Jornada 1", "Grupo I", "2026-06-16T16:00"),
      M("Argentina", "Argelia", "Jornada 1", "Grupo J", "2026-06-16T19:00"),
      M("Austria", "Jordan", "Jornada 1", "Grupo J", "2026-06-16T21:00"),
      M("Ghana", "Panama", "Jornada 1", "Grupo L", "2026-06-17T17:00"),
      M("England", "Croatia", "Jornada 1", "Grupo L", "2026-06-17T14:00"),
      M("Portugal", "Congo", "Jornada 1", "Grupo K", "2026-06-17T11:00"),
      M("Uzbekistan", "Colombia", "Jornada 1", "Grupo K", "2026-06-17T20:00"),

      // JORNADA 2
      M("Czechia", "South Africa", "Jornada 2", "Grupo A", "2026-06-18T22:00"),
      M("Switzerland", "Bosnia", "Jornada 2", "Grupo B", "2026-06-18T13:00"),
      M("Canada", "Qatar", "Jornada 2", "Grupo B", "2026-06-18T16:00"),
      M("Mexico", "South Korea", "Jornada 2", "Grupo A", "2026-06-18T19:00"),
      M("Brazil", "Haiti", "Jornada 2", "Grupo C", "2026-06-19T19:00"),
      M("Scotland", "Morocco", "Jornada 2", "Grupo C", "2026-06-19T16:00"),
      M("Turkey", "Paraguay", "Jornada 2", "Grupo D", "2026-06-19T21:00"),
      M("United States", "Australia", "Jornada 2", "Grupo D", "2026-06-19T13:00"),
      M("Germany", "Ivory Coast", "Jornada 2", "Grupo E", "2026-06-20T14:00"),
      M("Ecuador", "Curacao", "Jornada 2", "Grupo E", "2026-06-20T18:00"),
      M("Netherlands", "Sweden", "Jornada 2", "Grupo F", "2026-06-20T11:00"),
      M("Tunisia", "Japan", "Jornada 2", "Grupo F", "2026-06-20T21:00"),
      M("Uruguay", "Cape Verde", "Jornada 2", "Grupo G", "2026-06-21T16:00"),
      M("Spain", "Saudi Arabia", "Jornada 2", "Grupo G", "2026-06-21T22:00"),
      M("Belgium", "Iran", "Jornada 2", "Grupo H", "2026-06-21T13:00"),
      M("New Zealand", "Egypt", "Jornada 2", "Grupo H", "2026-06-21T19:00"),
      M("Norway", "Senegal", "Jornada 2", "Grupo I", "2026-06-22T18:00"),
      M("France", "Iraq", "Jornada 2", "Grupo I", "2026-06-22T15:00"),
      M("Argentina", "Austria", "Jornada 2", "Grupo J", "2026-06-22T11:00"),
      M("Jordan", "Argelia", "Jornada 2", "Grupo J", "2026-06-22T21:00"),
      M("England", "Ghana", "Jornada 2", "Grupo L", "2026-06-23T14:00"),
      M("Panama", "Croatia", "Jornada 2", "Grupo L", "2026-06-23T17:00"),
      M("Portugal", "Uzbekistan", "Jornada 2", "Grupo K", "2026-06-23T11:00"),
      M("Colombia", "Congo", "Jornada 2", "Grupo K", "2026-06-23T20:00"),

      // JORNADA 3
      M("Scotland", "Brazil", "Jornada 3", "Grupo C", "2026-06-24T16:00"),
      M("Morocco", "Haiti", "Jornada 3", "Grupo C", "2026-06-24T16:00"),
      M("Switzerland", "Canada", "Jornada 3", "Grupo B", "2026-06-24T13:00"),
      M("Bosnia", "Qatar", "Jornada 3", "Grupo B", "2026-06-24T13:00"),
      M("Czechia", "Mexico", "Jornada 3", "Grupo A", "2026-06-24T19:00"),
      M("South Africa", "South Korea", "Jornada 3", "Grupo A", "2026-06-24T19:00"),
      M("Curacao", "Ivory Coast", "Jornada 3", "Grupo E", "2026-06-25T14:00"),
      M("Ecuador", "Germany", "Jornada 3", "Grupo E", "2026-06-25T14:00"),
      M("Japan", "Sweden", "Jornada 3", "Grupo F", "2026-06-25T17:00"),
      M("Tunisia", "Netherlands", "Jornada 3", "Grupo F", "2026-06-25T17:00"),
      M("Turkey", "United States", "Jornada 3", "Grupo D", "2026-06-25T20:00"),
      M("Paraguay", "Australia", "Jornada 3", "Grupo D", "2026-06-25T20:00"),
      M("Norway", "France", "Jornada 3", "Grupo I", "2026-06-26T13:00"),
      M("Senegal", "Iraq", "Jornada 3", "Grupo I", "2026-06-26T13:00"),
      M("Egypt", "Iran", "Jornada 3", "Grupo H", "2026-06-26T21:00"),
      M("New Zealand", "Belgium", "Jornada 3", "Grupo H", "2026-06-26T21:00"),
      M("Cape Verde", "Saudi Arabia", "Jornada 3", "Grupo G", "2026-06-26T18:00"),
      M("Uruguay", "Spain", "Jornada 3", "Grupo G", "2026-06-26T18:00"),
      M("Panama", "England", "Jornada 3", "Grupo L", "2026-06-27T15:00"),
      M("Croatia", "Ghana", "Jornada 3", "Grupo L", "2026-06-27T15:00"),
      M("Argelia", "Austria", "Jornada 3", "Grupo J", "2026-06-27T20:00"),
      M("Jordan", "Argentina", "Jornada 3", "Grupo J", "2026-06-27T20:00"),
      M("Colombia", "Portugal", "Jornada 3", "Grupo K", "2026-06-27T17:00"),
      M("Congo", "Uzbekistan", "Jornada 3", "Grupo K", "2026-06-27T17:00"),
    ];

    // Normalize name for matching
    const norm = (s) => (s || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    const getKey = (local, visitor, round) => `${norm(local)}-${norm(visitor)}-${norm(round)}`;

    let updatedCount = 0;
    let skippedCount = 0;
    let unmatchedCount = 0;

    try {
      for (const fsDoc of existingDocs) {
        const fsMatch = fsDoc.data();
        const fsKey = getKey(fsMatch.local, fsMatch.visitor, fsMatch.round);
        const candidate = initialMatches.find(m => getKey(m.local, m.visitor, m.round) === fsKey);
        if (candidate) {
          if (fsMatch.date !== candidate.date) {
            await updateDoc(doc(db, 'matches', fsDoc.id), { date: candidate.date });
            updatedCount++;
          } else {
            skippedCount++;
          }
        } else {
          unmatchedCount++;
        }
      }
      alert(`Sincronización completada.\nActualizados: ${updatedCount}\nYa correctos: ${skippedCount}\nSin coincidencia: ${unmatchedCount}`);
      fetchData();
    } catch (e) {
      alert("Error durante sincronización: " + e.message);
    }
  }

  const handleDeleteMatch = async (matchId) => {
    if (!window.confirm("¿Seguro que quieres borrar este partido? Esto no se puede deshacer.")) return;
    try {
      await deleteDoc(doc(db, 'matches', matchId));
      fetchData();
    } catch (e) {
      alert("Error al borrar: " + e.message);
    }
  }

  const handleCreateMatch = async (e) => {
    e.preventDefault()
    if (!newMatch.local || !newMatch.visitor || !newMatch.round) {
      alert("Por favor selecciona los equipos local, visitante y la fase.")
      return
    }
    try {
      await addDoc(collection(db, 'matches'), {
        local: newMatch.local,
        visitor: newMatch.visitor,
        round: newMatch.round,
        group: newMatch.group || '',
        date: newMatch.date || '',
        localScore: null,
        visitorScore: null,
        finished: false,
        order: matches.length ? Math.max(...matches.map(m => m.order || 0)) + 1 : 1
      })
      alert("Partido creado exitosamente")
      setNewMatch({ local: '', visitor: '', round: newMatch.round, group: '', date: '' })
      fetchData()
    } catch (e) {
      alert("Error al crear partido: " + e.message)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    if (!newUserName.trim()) return
    const code = newUserName.trim().toLowerCase().replace(/\s+/g, '') + Math.floor(100 + Math.random() * 900)
    
    try {
      await addDoc(collection(db, 'users'), {
        name: newUserName.trim(),
        accessCode: code,
        role: 'user',
        phone: newPhone.trim() || ''
      })
      setNewUserName('')
      setNewPhone('')
      fetchData()
      alert("Usuario creado exitosamente: " + code)
    } catch (e) {
      alert("Error creando usuario: " + e.message)
    }
  }

  const handleApproveRequest = async (request) => {
    try {
      const code = request.name.trim().toLowerCase().replace(/\s+/g, '') + Math.floor(100 + Math.random() * 900)
      
      await addDoc(collection(db, 'users'), {
        name: request.name.trim(),
        accessCode: code,
        role: 'user',
        phone: request.phone || ''
      })
      
      await deleteDoc(doc(db, 'registrationRequests', request.id))
      
      alert(`Usuario creado exitosamente.\n\nNombre: ${request.name}\nCódigo: ${code}\nCelular: ${request.phone}\n\nPuedes enviarle este código al usuario.`)
      fetchData()
    } catch (e) {
      alert("Error al aprobar solicitud: " + e.message)
    }
  }

  const handleDeleteRequest = async (requestId) => {
    if (!window.confirm("¿Seguro que quieres borrar esta solicitud?")) return
    try {
      await deleteDoc(doc(db, 'registrationRequests', requestId))
      fetchData()
    } catch (e) {
      alert("Error al borrar solicitud: " + e.message)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("¿Seguro que quieres borrar este usuario y todos sus pronósticos? Esto no se puede deshacer.")) return
    try {
      await deleteDoc(doc(db, 'users', userId))
      const pSnap = await getDocs(query(collection(db, 'predictions'), where('userId', '==', userId)))
      for (const p of pSnap.docs) await deleteDoc(doc(db, 'predictions', p.id))
      await deleteDoc(doc(db, 'extraPredictions', userId))
      fetchData()
    } catch (e) {
      alert("Error al borrar usuario: " + e.message)
    }
  }

  const handleRenameUser = async (userId, currentName, currentAccessCode) => {
    const newName = window.prompt("Ingresa el nuevo nombre:", currentName)
    if (newName === null) return // User cancelled
    const finalName = newName.trim() || currentName

    const newCode = window.prompt("Ingresa el nuevo código de acceso (con el que inician sesión):", currentAccessCode)
    if (newCode === null) return // User cancelled
    const finalCode = newCode.trim() || currentAccessCode

    if (finalName === currentName && finalCode === currentAccessCode) return // No changes

    try {
      await updateDoc(doc(db, 'users', userId), { name: finalName, accessCode: finalCode })
      fetchData()
    } catch (e) {
      alert("Error al renombrar: " + e.message)
    }
  }

  const handleTogglePaid = async (userId, currentValue) => {
    try {
      await updateDoc(doc(db, 'users', userId), { paid: !currentValue })
      fetchData()
    } catch (e) {
      alert("Error al actualizar estado de pago: " + e.message)
    }
  }

  const handleUpdateScore = async (matchId, localScore, visitorScore) => {
    try {
      const parsedLocal = localScore === '' ? null : Math.floor(Math.abs(Number(localScore)))
      const parsedVisitor = visitorScore === '' ? null : Math.floor(Math.abs(Number(visitorScore)))
      await updateDoc(doc(db, 'matches', matchId), {
        localScore: parsedLocal,
        visitorScore: parsedVisitor,
        finished: parsedLocal !== null && parsedVisitor !== null
      })
      fetchData()
    } catch (e) {
      alert("Error actualizando marcador: " + e.message)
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

  return (
    <div>
      <nav style={{ flexWrap: 'wrap' }}>
        <button className={activeTab === 'matches' ? 'active' : 'secondary'} onClick={() => setActiveTab('matches')}>Partidos</button>
        {user.role === 'admin' && (
          <>
            <button className={activeTab === 'users' ? 'active' : 'secondary'} onClick={() => setActiveTab('users')}>Usuarios</button>
            <button className={activeTab === 'requests' ? 'active' : 'secondary'} onClick={() => setActiveTab('requests')}>
              Solicitudes {registrationRequests.length > 0 && <span style={{ background: 'var(--accent)', color: 'white', padding: '0.1rem 0.5rem', borderRadius: '10px', fontSize: '0.8rem', marginLeft: '0.3rem' }}>{registrationRequests.length}</span>}
            </button>
            <button className={activeTab === 'settings' ? 'active' : 'secondary'} onClick={() => setActiveTab('settings')}>Config y Extras</button>
          </>
        )}
        <button className={activeTab === 'calendar' ? 'active' : 'secondary'} onClick={() => setActiveTab('calendar')}>Calendario</button>
        {(user.role === 'admin' || user.role === 'marcadores') && (
          <button className={activeTab === 'leaderboard' ? 'active' : 'secondary'} onClick={() => setActiveTab('leaderboard')}>Tabla</button>
        )}
        <button className="secondary" onClick={onLogout}>Salir</button>
      </nav>

      {activeTab === 'requests' && (
        <div className="card">
          <h2>Solicitudes de Registro</h2>
          <p className="subtitle" style={{ marginBottom: '2rem' }}>Usuarios que han pedido unirse a la quiniela.</p>

          {registrationRequests.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No hay solicitudes pendientes.</p>
          ) : (
            <div className="table-responsive">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 'max-content', paddingBottom: '1rem' }}>
                {registrationRequests.map(req => (
                  <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>{req.name}</h3>
                      <p style={{ color: 'var(--text-muted)', margin: 0, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        Celular: {req.phone}
                        <button 
                          onClick={() => { navigator.clipboard.writeText(req.phone); alert('Celular copiado: ' + req.phone); }} 
                          style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', width: 'auto', background: 'transparent', border: '1px solid var(--text-muted)', color: 'var(--text-muted)', borderRadius: '4px' }}
                          title="Copiar Celular"
                        >
                          📋 Copiar
                        </button>
                      </p>
                      {req.createdAt && <p style={{ fontSize: '0.8rem', color: 'gray', marginTop: '0.2rem' }}>{new Date(req.createdAt).toLocaleString()}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => handleApproveRequest(req)} style={{ width: 'auto', background: 'var(--secondary)', color: 'var(--bg-dark)' }}>Aprobar y Crear Usuario</button>
                      <button onClick={() => handleDeleteRequest(req.id)} className="secondary" style={{ width: 'auto', border: '1px solid var(--accent)', color: 'var(--accent)' }}>Borrar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="card">
          <h2>Fechas Límite (Cierre de Pronósticos)</h2>
          <p className="subtitle">Si configuras una fecha y hora, los usuarios no podrán modificar nada de esa fase después de ese momento.</p>
          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {phases.map(p => (
              <div key={p} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)'}}>
                <span style={{ fontWeight: 'bold' }}>{p}</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="datetime-local" 
                    style={{ width: 'auto', padding: '0.3rem 0.5rem', fontSize: '0.8rem', height: 'auto' }}
                    value={deadlines[p] || ''}
                    onChange={(e) => setDeadlines({ ...deadlines, [p]: e.target.value })}
                  />
                  <button onClick={() => handleSaveDeadline(p)} style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.8rem', textTransform: 'none', height: 'auto' }}>Guardar</button>
                </div>
              </div>
            ))}
          </div>

          <h2 style={{ marginTop: '3rem' }}>Resultados: Puntos Extra</h2>
          <p className="subtitle">Alimenta estos resultados al final del torneo para sumar los puntos extra a los usuarios.</p>
          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label>1. Campeón</label>
              <select value={extraResults.champion || ''} onChange={e => handleSaveExtraResult('champion', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                <option value="">Aún no definido...</option>
                {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
              </select>
            </div>
            <div>
              <label>2. Subcampeón</label>
              <select value={extraResults.runnerUp || ''} onChange={e => handleSaveExtraResult('runnerUp', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                <option value="">Aún no definido...</option>
                {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
              </select>
            </div>
            <div>
              <label>3. Tercer Lugar</label>
              <select value={extraResults.thirdPlace || ''} onChange={e => handleSaveExtraResult('thirdPlace', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                <option value="">Aún no definido...</option>
                {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
              </select>
            </div>
            <div>
              <label>4. Goleador del Torneo (Apellido exacto)</label>
              <input type="text" value={extraResults.topScorer || ''} onChange={e => handleSaveExtraResult('topScorer', e.target.value)} placeholder="Ej. Messi" onBlur={(e) => alert("Goleador actualizado")} />
            </div>
            <div>
              <label>5. País más goleador</label>
              <select value={extraResults.topScoringTeam || ''} onChange={e => handleSaveExtraResult('topScoringTeam', e.target.value)} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%'}}>
                <option value="">Aún no definido...</option>
                {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
              </select>
            </div>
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
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Faltantes de:</span>
            <select value={selectedLeaderboardPhase} onChange={(e) => setSelectedLeaderboardPhase(e.target.value)} style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.1)'}}>
              {phases.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginLeft: '1rem' }}>Ver Pronósticos:</span>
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
                {leaderboard.map((u, index) => {
                  const missingCount = getMissingCount(u.id, selectedLeaderboardPhase)
                  return (
                    <tr key={u.id}>
                      <td className="user-cell col-sticky col-user" style={{paddingLeft: '1.5rem', zIndex: 3}}>
                        <div style={{display: 'flex', alignItems: 'center'}}>
                          <span style={{ marginRight: '0.5rem', minWidth: '1.5rem' }}>{index + 1}.</span>
                          {u.avatarUrl ? (
                            <img src={u.avatarUrl} alt={u.name} className="avatar table-avatar" />
                          ) : (
                            <div className="avatar table-avatar">{u.name.charAt(0)}</div>
                          )}
                          <span style={{ marginRight: '0.3rem' }}>{u.name}</span>
                          {missingCount > 0 ? (
                            <span className="missing-badge" title={`Faltan ${missingCount} pronósticos`}>{missingCount}</span>
                          ) : (
                            <span className="missing-badge" style={{background: 'var(--secondary)', color: 'var(--bg-dark)'}} title="Todo lleno">OK</span>
                          )}
                        </div>
                      </td>
                      {selectedLBPredictionMatch && (
                        <td className="col-sticky col-prediction" style={{fontWeight: 'bold', zIndex: 3, borderRight: '1px solid rgba(255,255,255,0.05)'}}>
                          {(() => {
                            if (!isPhaseLocked(selectedLBPredictionPhase)) return <span style={{color: 'var(--accent)'}}>🔒 Oculto</span>;
                            const p = predictions.find(pr => pr.userId === u.id && pr.matchId === selectedLBPredictionMatch);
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
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <h2>Gestión de Administrador</h2>
          <div style={{ marginTop: '1rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: 'var(--text-muted)' }}>Clave de Acceso al Panel de Admin</label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <input 
                type="text" 
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
              <button onClick={handleSaveAdminPassword} style={{ width: 'auto' }}>Guardar Clave</button>
            </div>
          </div>
          <div style={{ marginTop: '1rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ color: 'var(--text-muted)' }}>Clave de Acceso para Solo Marcadores</label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <input 
                type="text" 
                value={marcadoresPassword}
                onChange={(e) => setMarcadoresPassword(e.target.value)}
              />
              <button onClick={handleSaveMarcadoresPassword} style={{ width: 'auto' }}>Guardar Clave</button>
            </div>
          </div>

          <hr style={{ border: '1px solid rgba(255,255,255,0.05)', margin: '2rem 0' }} />

          <h2>Crear Usuario</h2>
          <form onSubmit={handleCreateUser} style={{ display: 'flex', gap: '1rem', marginTop: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              placeholder="Nombre del usuario" 
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              style={{ flex: 1 }}
            />
            <input 
              type="text" 
              placeholder="Celular (Opcional)" 
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" style={{ width: 'auto' }}>Crear</button>
          </form>

          <h2>Lista de Usuarios</h2>
          <div className="table-responsive" style={{ marginTop: '1rem' }}>
            <div style={{ minWidth: 'max-content', paddingBottom: '1rem' }}>
              {users.map(u => (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 0.5rem 0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.1)', gap: '1.5rem' }}>
                  <div style={{ position: 'sticky', left: 0, background: 'var(--bg-card)', zIndex: 1, paddingLeft: '0.5rem', paddingRight: '1rem', display: 'inline-flex', alignItems: 'center', fontWeight: 'bold', boxShadow: '5px 0 5px -5px rgba(0,0,0,0.8)', minWidth: '120px' }}>
                    <span>{u.name}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexGrow: 1, gap: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <strong style={{ color: 'var(--secondary)' }}>{u.accessCode}</strong>
                      {u.phone && (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          📱 {u.phone}
                          <button 
                            onClick={() => { navigator.clipboard.writeText(u.phone); alert('Celular copiado: ' + u.phone); }} 
                            style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', width: 'auto', background: 'transparent', border: '1px solid var(--text-muted)', color: 'var(--text-muted)', borderRadius: '4px' }}
                            title="Copiar Celular"
                          >
                            📋 Copiar
                          </button>
                        </span>
                      )}
                    </div>
                    {u.role !== 'admin' && (
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <label style={{display: 'flex', alignItems: 'center', gap: '0.3rem', marginRight: '1rem', cursor: 'pointer'}}>
                          <input type="checkbox" checked={!!u.paid} onChange={() => handleTogglePaid(u.id, !!u.paid)} style={{width: 'auto'}} />
                          <span style={{fontSize: '0.85rem', color: u.paid ? 'var(--secondary)' : 'var(--text-muted)'}}>Pagado</span>
                        </label>
                        <button onClick={() => handleRenameUser(u.id, u.name, u.accessCode)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', width: 'auto', background: 'transparent', border: '1px solid var(--secondary)', color: 'var(--secondary)' }}>✎ Renombrar</button>
                        <button onClick={() => handleDeleteUser(u.id)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', width: 'auto', background: 'transparent', border: '1px solid var(--accent)', color: 'var(--accent)' }}>✕ Borrar</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'matches' && (
        <div className="card">
          <h2>Partidos</h2>
          <p className="subtitle">Actualiza los marcadores reales. Déjalos vacíos si no han jugado.</p>
          
          {user.role === 'admin' && (
            <>
              <button onClick={handleLoadInitialMatches} style={{ marginTop: '1rem', background: 'var(--bg-dark)' }}>
                ↺ Recargar Partidos Iniciales (borra los actuales)
              </button>

              <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                <h3>Crear Partido Manual</h3>
                <form onSubmit={handleCreateMatch} style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                  <select value={newMatch.local} onChange={(e) => setNewMatch({...newMatch, local: e.target.value})} style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', background: 'rgba(15,23,42,0.8)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', minWidth: '140px' }}>
                    <option value="">-- Local --</option>
                    {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                  </select>
                  <select value={newMatch.visitor} onChange={(e) => setNewMatch({...newMatch, visitor: e.target.value})} style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', background: 'rgba(15,23,42,0.8)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', minWidth: '140px' }}>
                    <option value="">-- Visitante --</option>
                    {countryList.map(c => <option key={c} value={c}>{getSpanishName(c)}</option>)}
                  </select>
                  <select value={newMatch.round} onChange={(e) => setNewMatch({...newMatch, round: e.target.value})} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(15,23,42,0.8)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {phases.filter(p => p !== 'Puntos Extra').map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input type="text" placeholder="Grupo (ej. Grupo A)" value={newMatch.group} onChange={(e) => setNewMatch({...newMatch, group: e.target.value})} style={{ flex: 1, minWidth: '130px' }} />
                  <input type="datetime-local" value={newMatch.date} onChange={(e) => setNewMatch({...newMatch, date: e.target.value})} style={{ flex: 1, minWidth: '180px' }} />
                  <button type="submit" style={{ width: 'auto' }}>Añadir</button>
                </form>
              </div>
            </>
          )}

          <div style={{ marginTop: '2rem' }}>
            <div style={{ marginTop: '1.25rem', marginBottom: '1.25rem' }}>
              <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '0.5rem', color: 'var(--secondary)', fontSize: '0.9rem' }}>Filtrar por Jornada / Fase:</label>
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
                      onClick={() => setNewMatch({...newMatch, round: ph.key})}
                      className={newMatch.round === ph.key ? 'active' : 'secondary'}
                      style={{
                        padding: '0.5rem 0.25rem',
                        fontSize: '0.85rem',
                        fontWeight: 'bold',
                        borderRadius: '8px',
                        textTransform: 'none',
                        height: 'auto',
                        border: newMatch.round === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                        boxShadow: newMatch.round === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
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
                      onClick={() => setNewMatch({...newMatch, round: ph.key})}
                      className={newMatch.round === ph.key ? 'active' : 'secondary'}
                      style={{
                        padding: '0.5rem 0.25rem',
                        fontSize: '0.85rem',
                        fontWeight: 'bold',
                        borderRadius: '8px',
                        textTransform: 'none',
                        height: 'auto',
                        border: newMatch.round === ph.key ? '1px solid var(--secondary)' : '1px solid rgba(255,255,255,0.1)',
                        boxShadow: newMatch.round === ph.key ? '0 0 10px rgba(0,255,115,0.2)' : 'none',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {ph.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {(() => {
              const phaseMatches = matches.filter(m => m.round === newMatch.round);
              if (phaseMatches.length === 0) return <p style={{textAlign:'center',color:'var(--text-muted)'}}>No hay partidos en esta fase.</p>;
              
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
                                <input type="number" min="0" step="1" className="score-input" defaultValue={m.localScore ?? ''}
                                  onBlur={(e) => handleUpdateScore(m.id, e.target.value, m.visitorScore ?? '')}
                                  onKeyDown={(e) => { if(e.key==='.'||e.key==='-'||e.key==='e') e.preventDefault() }} />
                                <span className="vs">-</span>
                                <input type="number" min="0" step="1" className="score-input" defaultValue={m.visitorScore ?? ''}
                                  onBlur={(e) => handleUpdateScore(m.id, m.localScore ?? '', e.target.value)}
                                  onKeyDown={(e) => { if(e.key==='.'||e.key==='-'||e.key==='e') e.preventDefault() }} />
                              </div>
                              <div className="team">
                                {renderFlag(m.visitor)}
                                <span className="team-name">{getSpanishName(m.visitor)}</span>
                              </div>
                              {user.role === 'admin' && (
                                <button onClick={() => handleDeleteMatch(m.id)}
                                  style={{ width: 'auto', padding: '0.5rem', background: 'transparent', color: 'var(--accent)', border: '1px solid var(--accent)', marginLeft: '0.5rem', flexShrink: 0 }}
                                  title="Borrar">✕</button>
                              )}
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
    </div>
  )
}
