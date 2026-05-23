import fs from 'fs';

const filePath = 'src/components/AdminPanel.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// Normalize line endings to LF to avoid CRLF mismatch
const normalized = content.replace(/\r\n/g, '\n');

const target = `  const handleDeleteMatch = async (matchId) => {
    if (!window.confirm("¿Seguro que quieres borrar este partido? Esto no se puede deshacer.")) return;
    try {
      await deleteDoc(doc(db, 'matches', matchId));
      fetchData();
    } catch (e) {
      alert("Error al borrar: " + e.message);
    }
  }`;

const replacement = `  const handleDeleteMatch = async (matchId) => {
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
  }`;

if (normalized.includes(target)) {
  const result = normalized.replace(target, replacement);
  // Write back with CRLF if original file had them, or just let git handle it.
  // We can write back normalized with CRLF
  const crlfResult = result.replace(/\n/g, '\r\n');
  fs.writeFileSync(filePath, crlfResult, 'utf8');
  console.log("Successfully fixed AdminPanel.jsx by defining handleCreateMatch!");
} else {
  console.error("Still could not find the target block even with normalization!");
}
