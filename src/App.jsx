import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from './firebase'
import { getFlagUrl, getCountryCode, getSpanishName } from './utils/flags'
import { enrichMatch } from './utils/matchFallback'
import Login from './components/Login'
import UserPanel from './components/UserPanel'
import AdminPanel from './components/AdminPanel'

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('quinielaUser')
    return savedUser ? JSON.parse(savedUser) : null
  })
  
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [matches, setMatches] = useState([])

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  // Listen to matches in real-time when user is logged in
  useEffect(() => {
    if (!user) {
      setMatches([])
      return
    }
    const unsubscribe = onSnapshot(collection(db, 'matches'), (snapshot) => {
      const mData = snapshot.docs.map(doc => enrichMatch({ id: doc.id, ...doc.data() }))
      mData.sort((a, b) => (a.order || 0) - (b.order || 0))
      setMatches(mData)
    }, (error) => {
      console.error("Error fetching matches in real-time:", error)
    })
    return () => unsubscribe()
  }, [user])

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setDeferredPrompt(null)
      }
    } else {
      alert("Para instalar la app:\n\n📱 En iPhone (Safari): Toca el botón de Compartir (el cuadro con la flecha hacia arriba) y selecciona 'Agregar a Inicio'.\n\n🤖 En Android (Chrome): Toca los tres puntos arriba a la derecha y selecciona 'Instalar aplicación' o 'Agregar a la pantalla principal'.")
    }
  }

  // Whenever user changes, sync it to localStorage so they stay logged in
  useEffect(() => {
    if (user) {
      localStorage.setItem('quinielaUser', JSON.stringify(user))
    } else {
      localStorage.removeItem('quinielaUser')
    }
  }, [user])

  const renderFlag = (country) => {
    const url = getFlagUrl(country)
    return (
      <img 
        src={url} 
        alt={country} 
        style={{ width: '18px', height: '13px', borderRadius: '2px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)', display: 'inline-block' }}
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

  const getLocalDateString = (dateObj) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const parseMatchDateStr = (dateVal) => {
    if (!dateVal) return null;
    if (typeof dateVal.toDate === 'function') {
      return getLocalDateString(dateVal.toDate());
    }
    if (dateVal instanceof Date) {
      return getLocalDateString(dateVal);
    }
    if (typeof dateVal === 'string') {
      return dateVal.substring(0, 10);
    }
    return null;
  };

  const todayStr = getLocalDateString(new Date());
  const todayMatches = matches.filter(m => {
    const mDateStr = parseMatchDateStr(m.date);
    return mDateStr === todayStr;
  });

  return (
    <div className="container">
      {/* Dynamic Header */}
      {!user ? (
        // Standard Centered Header for Login
        <header style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
          <img src="/mascot.png" alt="Mascota" style={{ height: '120px', marginBottom: '1rem', filter: 'drop-shadow(0 0 10px rgba(0,255,115,0.5))' }} />
          <h1 className="brand">{import.meta.env.VITE_APP_TITLE || 'Quiniela Mundial 2026'}</h1>
          <p className="subtitle">México • EE.UU. • Canadá</p>
          
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button 
              onClick={handleInstallClick} 
              style={{ background: 'var(--secondary)', color: 'var(--bg-dark)', fontWeight: 'bold', width: 'auto', padding: '0.4rem 0.8rem', borderRadius: '30px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
            >
              📱 Instalar App
            </button>
            <button 
              onClick={() => window.location.reload()} 
              style={{ background: 'rgba(255, 255, 255, 0.1)', color: 'white', fontWeight: 'bold', width: 'auto', padding: '0.4rem 0.8rem', borderRadius: '30px', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
              title="Recargar página para obtener los datos más recientes"
            >
              🔄 Actualizar
            </button>
          </div>
        </header>
      ) : (
        // Premium Split Header for Logged-in Users
        <header className="logged-in-header" style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '2rem', 
          background: 'rgba(30, 41, 59, 0.4)', 
          padding: '1.25rem 1.5rem', 
          borderRadius: '16px', 
          border: '1px solid rgba(255, 255, 255, 0.05)', 
          backdropFilter: 'blur(10px)',
          gap: '1.5rem',
          flexWrap: 'wrap'
        }}>
          {/* Left Side: Branding */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 auto' }}>
            <img src="/mascot.png" alt="Mascota" style={{ height: '60px', filter: 'drop-shadow(0 0 8px rgba(0,255,115,0.4))' }} />
            <div>
              <h1 className="brand" style={{ fontSize: '1.75rem', margin: 0, textAlign: 'left', lineHeight: '1.2' }}>{import.meta.env.VITE_APP_TITLE === 'Quiniela Haro 2026' ? 'Quiniela Haro 2026' : 'Quiniela 2026'}</h1>
              <p className="subtitle" style={{ fontSize: '0.8rem', margin: 0, textAlign: 'left', color: 'var(--text-muted)' }}>México • EE.UU. • Canadá</p>
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                <button 
                  onClick={handleInstallClick} 
                  style={{ background: 'var(--secondary)', color: 'var(--bg-dark)', fontWeight: 'bold', width: 'auto', padding: '0.2rem 0.6rem', borderRadius: '20px', fontSize: '0.7rem', textTransform: 'none', height: 'auto' }}
                >
                  📱 Instalar
                </button>
                <button 
                  onClick={() => window.location.reload()} 
                  style={{ background: 'rgba(255, 255, 255, 0.08)', color: 'white', fontWeight: 'bold', width: 'auto', padding: '0.2rem 0.6rem', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.7rem', textTransform: 'none', height: 'auto' }}
                >
                  🔄 Actualizar
                </button>
              </div>
            </div>
          </div>

          {/* Right Side: Informative Matches of the Day Widget */}
          <div style={{ 
            flex: '1 1 300px', 
            background: 'rgba(15, 23, 42, 0.6)', 
            borderRadius: '12px', 
            padding: '0.75rem 1rem', 
            border: '1px solid rgba(255, 255, 255, 0.08)', 
            maxWidth: '100%' 
          }}>
            <div style={{ 
              fontSize: '0.7rem', 
              fontWeight: '900', 
              color: 'var(--secondary)', 
              textTransform: 'uppercase', 
              letterSpacing: '1px', 
              marginBottom: '0.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>⚽ Partidos del Día</span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                {new Date().toLocaleDateString('es-MX', { month: 'short', day: 'numeric' })}
              </span>
            </div>

            {todayMatches.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: 0, textAlign: 'center', padding: '0.25rem 0' }}>
                No hay partidos programados para hoy.
              </p>
            ) : (
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '0.3rem', 
                maxHeight: '110px', 
                overflowY: 'auto', 
                paddingRight: '0.2rem' 
              }}>
                {todayMatches.map(m => {
                  const finished = m.finished || (m.localScore !== null && m.visitorScore !== null);
                  return (
                    <div key={m.id} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      fontSize: '0.75rem', 
                      background: 'rgba(255,255,255,0.03)', 
                      borderRadius: '6px', 
                      padding: '0.25rem 0.5rem',
                      gap: '0.4rem'
                    }}>
                      {/* Local Team */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: '1 1 0', minWidth: 0 }}>
                        {renderFlag(m.local)}
                        <span style={{ fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={getSpanishName(m.local)}>
                          {getSpanishName(m.local)}
                        </span>
                      </div>

                      {/* Score Bubble */}
                      <div style={{ 
                        background: finished ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.05)', 
                        color: finished ? '#4ade80' : 'var(--text-muted)', 
                        padding: '0.1rem 0.5rem', 
                        borderRadius: '4px', 
                        fontWeight: '900', 
                        fontSize: '0.75rem', 
                        textAlign: 'center', 
                        minWidth: '40px',
                        border: finished ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(255,255,255,0.1)'
                      }}>
                        {finished ? `${m.localScore} - ${m.visitorScore}` : 'vs'}
                      </div>

                      {/* Visitor Team */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: '1 1 0', minWidth: 0, justifyContent: 'flex-end' }}>
                        <span style={{ fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }} title={getSpanishName(m.visitor)}>
                          {getSpanishName(m.visitor)}
                        </span>
                        {renderFlag(m.visitor)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </header>
      )}
      
      <Router>
        <Routes>
          <Route 
            path="/" 
            element={!user ? <Login setUser={setUser} /> : <Navigate to={user.role === 'admin' || user.role === 'marcadores' ? '/admin' : '/panel'} />} 
          />
          <Route 
            path="/panel/*" 
            element={user && user.role !== 'admin' && user.role !== 'marcadores' ? <UserPanel user={user} onLogout={() => setUser(null)} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/admin/*" 
            element={user && (user.role === 'admin' || user.role === 'marcadores') ? <AdminPanel user={user} onLogout={() => setUser(null)} /> : <Navigate to="/" />} 
          />
        </Routes>
      </Router>
    </div>
  )
}

export default App
