import { useState } from 'react'
import { collection, query, where, getDocs, getDoc, doc, addDoc } from 'firebase/firestore'
import { db } from '../firebase'

export default function Login({ setUser }) {
  const [accessCode, setAccessCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Registration States
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)
  const [regName, setRegName] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regError, setRegError] = useState('')
  const [regSuccess, setRegSuccess] = useState('')
  const [regLoading, setRegLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!accessCode.trim()) return

    setLoading(true)
    setError('')
    
    try {
      // Check Admin Password dynamically
      const adminDoc = await getDoc(doc(db, 'settings', 'admin'))
      let adminPassword = 'ADMIN2026' // fallback
      if (adminDoc.exists() && adminDoc.data().password) {
        adminPassword = adminDoc.data().password
      }

      // Check Marcadores Password dynamically
      const marcadoresDoc = await getDoc(doc(db, 'settings', 'marcadores'))
      let marcadoresPassword = 'MARCADORES2026' // fallback
      if (marcadoresDoc.exists() && marcadoresDoc.data().password) {
        marcadoresPassword = marcadoresDoc.data().password
      }

      if (accessCode.trim() === adminPassword) {
        setUser({ id: 'admin', name: 'Administrador', role: 'admin' })
        return
      }

      if (accessCode.trim() === marcadoresPassword) {
        setUser({ id: 'marcadores', name: 'Marcadores', role: 'marcadores' })
        return
      }

      const usersRef = collection(db, 'users')
      const q = query(usersRef, where('accessCode', '==', accessCode.trim()))
      const querySnapshot = await getDocs(q)
      
      if (querySnapshot.empty) {
        setError('Código de acceso inválido')
      } else {
        const userDoc = querySnapshot.docs[0]
        setUser({ id: userDoc.id, ...userDoc.data() })
      }
    } catch (err) {
      console.error(err)
      setError('Error al conectar con la base de datos')
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setRegError('')
    setRegSuccess('')

    if (!regName.trim() || !regPhone.trim()) {
      setRegError('Todos los campos son obligatorios')
      return
    }

    if (!/^[0-9+ ]+$/.test(regPhone)) {
      setRegError('El celular solo puede contener números, espacios y el símbolo +')
      return
    }

    // Check for minimum 10 digits
    const digitCount = regPhone.replace(/\D/g, '').length
    if (digitCount < 10) {
      setRegError('El celular debe tener al menos 10 dígitos')
      return
    }

    setRegLoading(true)
    try {
      await addDoc(collection(db, 'registrationRequests'), {
        name: regName.trim(),
        phone: regPhone.trim(),
        createdAt: new Date().toISOString()
      })
      setRegSuccess('Solicitud enviada. El administrador te enviará tu código pronto.')
      setRegName('')
      setRegPhone('')
      setTimeout(() => {
        setShowRegisterModal(false)
        setRegSuccess('')
      }, 4000)
    } catch (err) {
      console.error(err)
      setRegError('Error al enviar la solicitud')
    } finally {
      setRegLoading(false)
    }
  }

  return (
    <div className="card" style={{ maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <h2>Iniciar Sesión</h2>
      <p className="subtitle" style={{ marginBottom: '1.5rem' }}>Ingresa tu código de acceso para jugar</p>
      
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: '1rem' }}>
          <input 
            type="text" 
            placeholder="Ej. Juan123" 
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
          />
        </div>
        {error && <p style={{ color: 'var(--accent)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</p>}
        <button type="submit" disabled={loading} style={{ marginBottom: '1rem' }}>
          {loading ? 'Entrando...' : 'Ingresar'}
        </button>
      </form>

      <button className="secondary" onClick={() => setShowRulesModal(true)} style={{ marginBottom: '1rem', borderStyle: 'dashed' }}>
        📜 Reglas
      </button>

      <button className="secondary" onClick={() => setShowRegisterModal(true)}>
        Regístrate
      </button>

      {/* Registration Modal */}
      {showRegisterModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <button className="modal-close" onClick={() => setShowRegisterModal(false)}>✕</button>
            <h2 style={{ marginBottom: '1.5rem' }}>Solicitar Registro</h2>
            
            {regSuccess ? (
              <div style={{ background: 'rgba(34, 197, 94, 0.2)', padding: '1rem', borderRadius: '8px', color: '#4ade80', textAlign: 'center' }}>
                <p>{regSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} style={{ textAlign: 'left' }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Nombre y Apellido</label>
                  <input 
                    type="text" 
                    placeholder="Ej. Juan Pérez" 
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                  />
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Celular (Para recibir tu código)</label>
                  <input 
                    type="text" 
                    placeholder="Ej. 1234567890" 
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                  />
                </div>
                {regError && <p style={{ color: 'var(--accent)', marginBottom: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>{regError}</p>}
                <button type="submit" disabled={regLoading}>
                  {regLoading ? 'Enviando...' : 'Enviar Solicitud'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRulesModal && (
        <div className="modal-overlay" onClick={() => setShowRulesModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <button className="modal-close" onClick={() => setShowRulesModal(false)}>✕</button>
            <h2 style={{ color: 'var(--secondary)', marginBottom: '1rem' }}>Reglas de la Quiniela</h2>
            <div style={{ textAlign: 'left', maxHeight: '60vh', overflowY: 'auto', paddingRight: '1rem' }}>
              <ul className="rules-list" style={{ marginLeft: '1.5rem', marginBottom: '0' }}>
                <li style={{ marginBottom: '0.8rem' }}><strong>1.</strong> El costo de participación a la quiniela es de $500 pesos. El pago se tiene que realizar antes del inicio del primer partido del Mundial vía Money Pool (el link está en la sección pagos al iniciar sesión).</li>
                <li style={{ marginBottom: '0.8rem' }}><strong>2.</strong> Lo recaudado se repartirá de la siguiente manera:
                  <ul>
                    <li>1er lugar - 50%</li>
                    <li>2do lugar - 25%</li>
                    <li>3er lugar - 15%</li>
                    <li>Administración - 10%</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '0.8rem' }}><strong>3.</strong> El tiempo límite para cargar los resultados es previo al primer partido de cada Jornada (Fecha 1, Fecha 2, Fecha 3, Dieciseisavos, Octavos, Cuartos, Semifinal y Final). Al inicio de cada jornada se bloqueará el poder cargar resultados.</li>
                <li style={{ marginBottom: '0.8rem' }}><strong>4.</strong> Sistema de Puntaje:
                  <ul>
                    <li>Si le atinas al marcador exacto equivale a <strong>3 puntos</strong>.</li>
                    <li>Si le atinas al Ganador o Empate (no marcador exacto) equivale a <strong>1 punto</strong>.</li>
                    <li>Si no le atinas a nada equivale a <strong>0 puntos</strong>.</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '0.8rem' }}><strong>5.</strong> Los puntos a partir de octavos de final serán <strong>puntos dobles</strong>, para bien o para mal.</li>
                <li style={{ marginBottom: '0.8rem' }}><strong>6.</strong> Hay 5 comodines que hay que llenar antes del comienzo del mundial, que al atinarle te otorgan <strong>10 puntos extra</strong> cada uno:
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
            </div>
            <div style={{ marginTop: '2rem', textAlign: 'center' }}>
              <button onClick={() => setShowRulesModal(false)}>Entendido</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
