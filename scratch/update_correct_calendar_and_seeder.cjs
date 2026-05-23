const fs = require('fs');
const path = require('path');

const correctTimes = {
  1: "15:00", 2: "08:00", 3: "15:00", 4: "19:00", 5: "14:00", 6: "21:00", 7: "16:00", 8: "21:00", 9: "18:00", 10: "10:00",
  11: "15:00", 12: "20:00", 13: "19:00", 14: "22:00", 15: "21:00", 16: "15:00", 17: "15:00", 18: "18:00", 19: "20:00", 20: "21:00",
  21: "17:00", 22: "10:00", 23: "15:00", 24: "16:00", 25: "22:00", 26: "14:00", 27: "17:00", 28: "20:00", 29: "15:00", 30: "16:00",
  31: "20:00", 32: "10:00", 33: "14:00", 34: "17:00", 35: "20:00", 36: "11:00", 37: "17:00", 38: "22:00", 39: "14:00", 40: "20:00",
  41: "17:00", 42: "14:00", 43: "11:00", 44: "20:00", 45: "14:00", 46: "17:00", 47: "11:00", 48: "20:00", 49: "18:00", 50: "18:00",
  51: "15:00", 52: "15:00", 53: "20:00", 54: "20:00", 55: "08:00", 56: "08:00", 57: "14:00", 58: "14:00", 59: "20:00", 60: "20:00",
  61: "15:00", 62: "15:00", 63: "21:00", 64: "21:00", 65: "18:00", 66: "18:00", 67: "17:00", 68: "17:00", 69: "22:00", 70: "22:00",
  71: "19:00", 72: "19:00", 73: "17:00", 74: "16:00", 75: "21:00", 76: "22:00", 77: "17:00", 78: "20:00", 79: "22:00", 80: "12:00",
  81: "20:00", 82: "22:00", 83: "17:00", 84: "21:00", 85: "17:00", 86: "20:00", 87: "21:00", 88: "22:00", 89: "17:00", 90: "20:00",
  91: "17:00", 92: "20:00", 93: "17:00", 94: "20:00", 95: "10:00", 96: "17:00", 97: "17:00", 98: "17:00", 99: "17:00", 100: "20:00",
  101: "17:00", 102: "17:00", 103: "17:00", 104: "17:00"
};

// Check for M31 and other values against summary.
// Let's re-verify M31: 20:00 (Key Findings: "M31 (20:00)"). Correct!

// 1. Read existing calendarData.js
const calendarPath = path.resolve(__dirname, '../src/utils/calendarData.js');
let calendarContent = fs.readFileSync(calendarPath, 'utf8');

// Parse matches block and replace times
const matchesRegex = /(\{[\s\S]*?\})/g;
let updatedCalendarContent = calendarContent.replace(matchesRegex, (block) => {
  const idMatch = block.match(/"id":\s*(\d+)/);
  if (idMatch) {
    const id = parseInt(idMatch[1]);
    if (correctTimes[id]) {
      // Replace time field
      return block.replace(/"time":\s*"[^"]*"/, `"time": "${correctTimes[id]}"`);
    }
  }
  return block;
});

fs.writeFileSync(calendarPath, updatedCalendarContent, 'utf8');
console.log('Successfully updated calendarData.js with exact schedules!');

// 2. Sincronizar el sembrador de base de datos en AdminPanel.jsx
const adminPath = path.resolve(__dirname, '../src/components/AdminPanel.jsx');
let adminContent = fs.readFileSync(adminPath, 'utf8');

// The AdminPanel.jsx seeder looks like:
// M("Mexico", "South Africa", "Jornada 1", "Grupo A", "2026-06-11T15:00"),
// Let's parse each match in calendarMatches and produce the seeder initialMatches array.
const calendarMatches = require(calendarPath).calendarMatches;
const groupMatches = calendarMatches.filter(m => m.round.startsWith('Jornada'));

const spanishToEnglish = {
  "México": "Mexico",
  "Sudáfrica": "South Africa",
  "Corea del Sur": "South Korea",
  "Rep. Checa": "Czechia",
  "Canadá": "Canada",
  "Bosnia y Herzeg.": "Bosnia",
  "Estados Unidos": "United States",
  "Paraguay": "Paraguay",
  "Catar": "Qatar",
  "Suiza": "Switzerland",
  "Haití": "Haiti",
  "Escocia": "Scotland",
  "Brasil": "Brazil",
  "Marruecos": "Morocco",
  "Australia": "Australia",
  "Turquía": "Turkey",
  "Costa de Marfil": "Ivory Coast",
  "Ecuador": "Ecuador",
  "Alemania": "Germany",
  "Curazao": "Curacao",
  "Países Bajos": "Netherlands",
  "Japón": "Japan",
  "Suecia": "Sweden",
  "Túnez": "Tunisia",
  "Arabia Saudita": "Saudi Arabia",
  "Uruguay": "Uruguay",
  "España": "Spain",
  "Cabo Verde": "Cape Verde",
  "Irán": "Iran",
  "Nueva Zelanda": "New Zealand",
  "Bélgica": "Belgium",
  "Egipto": "Egypt",
  "Francia": "France",
  "Senegal": "Senegal",
  "Irak": "Iraq",
  "Noruega": "Norway",
  "Argentina": "Argentina",
  "Argelia": "Algeria",
  "Austria": "Austria",
  "Jordania": "Jordan",
  "Ghana": "Ghana",
  "Panamá": "Panama",
  "Inglaterra": "England",
  "Croacia": "Croatia",
  "Portugal": "Portugal",
  "Rep. del Congo": "Congo",
  "Uzbekistán": "Uzbekistan",
  "Colombia": "Colombia"
};

const groupsMap = {
  "Mexico": "Grupo A", "South Korea": "Grupo A", "Czechia": "Grupo A", "South Africa": "Grupo A",
  "Canada": "Grupo B", "Qatar": "Grupo B", "Switzerland": "Grupo B", "Bosnia": "Grupo B",
  "Brazil": "Grupo C", "Haiti": "Grupo C", "Scotland": "Grupo C", "Morocco": "Grupo C",
  "United States": "Grupo D", "Australia": "Grupo D", "Turkey": "Grupo D", "Paraguay": "Grupo D",
  "Germany": "Grupo E", "Ivory Coast": "Grupo E", "Ecuador": "Grupo E", "Curacao": "Grupo E",
  "Netherlands": "Grupo F", "Sweden": "Grupo F", "Japan": "Grupo F", "Tunisia": "Grupo F",
  "Spain": "Grupo G", "Saudi Arabia": "Grupo G", "Uruguay": "Grupo G", "Cape Verde": "Grupo G",
  "Belgium": "Grupo H", "Iran": "Grupo H", "New Zealand": "Grupo H", "Egypt": "Grupo H",
  "France": "Grupo I", "Iraq": "Grupo I", "Norway": "Grupo I", "Senegal": "Grupo I",
  "Argentina": "Grupo J", "Austria": "Grupo J", "Jordan": "Grupo J", "Algeria": "Grupo J",
  "Portugal": "Grupo K", "Uzbekistan": "Grupo K", "Colombia": "Grupo K", "Congo": "Grupo K",
  "England": "Grupo L", "Ghana": "Grupo L", "Panama": "Grupo L", "Croatia": "Grupo L"
};

const getEnglishSeederName = (spa) => {
  return spanishToEnglish[spa] || spa;
};

const seederLines = [];
groupMatches.forEach((m, idx) => {
  const engLocal = getEnglishSeederName(m.local);
  const engVisitor = getEnglishSeederName(m.visitor);
  const group = groupsMap[engLocal] || "Grupo TBD";
  const dateISO = `${m.date}T${m.time}`;
  const comment = idx === 0 ? "      // JORNADA 1\n" : (idx === 24 ? "\n      // JORNADA 2\n" : (idx === 48 ? "\n      // JORNADA 3\n" : ""));
  seederLines.push(`${comment}      M("${engLocal}", "${engVisitor}", "${m.round}", "${group}", "${dateISO}"),`);
});

const newInitialMatchesCode = `const initialMatches = [\n${seederLines.join('\n')}\n    ];`;

const initialMatchesRegex = /const\s+initialMatches\s*=\s*\[[\s\S]*?\];/;
if (!initialMatchesRegex.test(adminContent)) {
  console.error("Could not find initialMatches declaration in AdminPanel.jsx");
  process.exit(1);
}

let updatedAdminContent = adminContent.replace(initialMatchesRegex, newInitialMatchesCode);
fs.writeFileSync(adminPath, updatedAdminContent, 'utf8');
console.log('Successfully updated AdminPanel.jsx initialMatches seeder!');
