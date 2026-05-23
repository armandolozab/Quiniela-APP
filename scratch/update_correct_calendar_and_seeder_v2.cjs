const fs = require('fs');
const path = require('path');

const correctTimes = {
  "1": "13:00",
  "2": "20:00",
  "3": "13:00",
  "4": "19:00",
  "5": "19:00",
  "6": "21:00",
  "7": "16:00",
  "8": "13:00",
  "9": "17:00",
  "10": "11:00",
  "11": "14:00",
  "12": "20:00",
  "13": "16:00",
  "14": "22:00",
  "15": "19:00",
  "16": "13:00",
  "17": "13:00",
  "18": "16:00",
  "19": "19:00",
  "20": "21:00",
  "21": "14:00",
  "22": "17:00",
  "23": "11:00",
  "24": "20:00",
  "25": "22:00",
  "26": "13:00",
  "27": "16:00",
  "28": "19:00",
  "29": "19:00",
  "30": "16:00",
  "31": "21:00",
  "32": "13:00",
  "33": "14:00",
  "34": "18:00",
  "35": "11:00",
  "36": "21:00",
  "37": "16:00",
  "38": "22:00",
  "39": "13:00",
  "40": "19:00",
  "41": "18:00",
  "42": "15:00",
  "43": "11:00",
  "44": "21:00",
  "45": "14:00",
  "46": "17:00",
  "47": "11:00",
  "48": "20:00",
  "49": "16:00",
  "50": "16:00",
  "51": "13:00",
  "52": "13:00",
  "53": "19:00",
  "54": "19:00",
  "55": "14:00",
  "56": "14:00",
  "57": "17:00",
  "58": "17:00",
  "59": "20:00",
  "60": "20:00",
  "61": "13:00",
  "62": "13:00",
  "63": "21:00",
  "64": "21:00",
  "65": "18:00",
  "66": "18:00",
  "67": "15:00",
  "68": "15:00",
  "69": "20:00",
  "70": "20:00",
  "71": "17:00",
  "72": "17:00",
  "73": "13:00",
  "74": "14:00",
  "75": "19:00",
  "76": "11:00",
  "77": "15:00",
  "78": "12:00",
  "79": "19:00",
  "80": "22:00",
  "81": "18:00",
  "82": "14:00",
  "83": "17:00",
  "84": "13:00",
  "85": "21:00",
  "86": "16:00",
  "87": "19:30",
  "88": "12:00",
  "89": "15:00",
  "90": "11:00",
  "91": "14:00",
  "92": "18:00",
  "93": "13:00",
  "94": "18:00",
  "95": "10:00",
  "96": "14:00",
  "97": "14:00",
  "98": "13:00",
  "99": "15:00",
  "100": "19:00",
  "101": "13:00",
  "102": "13:00",
  "103": "15:00",
  "104": "13:00"
};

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

// 2. Synchronize the seeder in AdminPanel.jsx
const adminPath = path.resolve(__dirname, '../src/components/AdminPanel.jsx');
let adminContent = fs.readFileSync(adminPath, 'utf8');

// The AdminPanel.jsx seeder looks like:
// M("Mexico", "South Africa", "Jornada 1", "Grupo A", "2026-06-11T15:00"),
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
