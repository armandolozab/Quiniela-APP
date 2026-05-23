const fs = require('fs');
const path = require('path');

const calendarPath = path.resolve(__dirname, '../src/utils/calendarData.js');
const calendarContent = fs.readFileSync(calendarPath, 'utf8');
const calendarMatches = require(calendarPath).calendarMatches;

const rawNewInput = `Mexico	South Africa	1:00 PM
South Korea	UEFA D	8:00 PM
Canada	UEFA A	1:00 PM
United States	Paraguay	7:00 PM
Qatar	Switzerland	1:00 PM
Brazil	Morocco	4:00 PM
Haiti	Scotland	7:00 PM
Australia	UEFA C	9:00 PM
Germany	Curacao	11:00 AM
Netherlands	Japan	2:00 PM
Ivory Coast	Ecuador	5:00 PM
UEFA B	Tunisia	8:00 PM
Spain	Cape Verde	10:00 PM
Belgium	Egypt	1:00 PM
Saudi Arabia	Uruguay	4:00 PM
Iran	New Zealand	7:00 PM
France	Senegal	1:00 PM
FIFA 2	Norway	4:00 PM
Argentina	Algeria	7:00 PM
Austria	Jordan	9:00 PM
Portugal	FIFA 1	11:00 AM
England	Croatia	2:00 PM
Ghana	Panama	5:00 PM
Uzbekistan	Colombia	8:00 PM
UEFA D	South Africa	10:00 PM
Switzerland	UEFA A	1:00 PM
Canada	Qatar	4:00 PM
Mexico	South Korea	7:00 PM
United States	Australia	1:00 PM
Scotland	Morocco	4:00 PM
Brazil	Haiti	7:00 PM
UEFA C	Paraguay	9:00 PM
Netherlands	UEFA B	11:00 AM
Germany	Ivory Coast	2:00 PM
Ecuador	Curacao	6:00 PM
Tunisia	Japan	9:00 PM
Spain	Saudi Arabia	10:00 PM
Belgium	Iran	1:00 PM
Uruguay	Cape Verde	4:00 PM
New Zealand	Egypt	7:00 PM
Argentina	Austria	11:00 AM
France	FIFA 2	3:00 PM
Norway	Senegal	6:00 PM
Jordan	Algeria	9:00 PM
Portugal	Uzbekistan	11:00 AM
England	Ghana	2:00 PM
Panama	Croatia	5:00 PM
Colombia	FIFA 1	8:00 PM
Switzerland	Canada	1:00 PM
UEFA A	Qatar	1:00 PM
Scotland	Brazil	4:00 PM
Morocco	Haiti	4:00 PM
UEFA D	Mexico	7:00 PM
South Africa	South Korea	7:00 PM
Curacao	Ivory Coast	2:00 PM
Ecuador	Germany	2:00 PM
Japan	UEFA B	5:00 PM
Tunisia	Netherlands	5:00 PM
UEFA C	United States	8:00 PM
Paraguay	Australia	8:00 PM
Norway	France	1:00 PM
Senegal	FIFA 2	1:00 PM
Cape Verde	Saudi Arabia	6:00 PM
Uruguay	Spain	6:00 PM
Egypt	Iran	9:00 PM
New Zealand	Belgium	9:00 PM
Panama	England	3:00 PM
Croatia	Ghana	3:00 PM
Colombia	Portugal	5:00 PM
FIFA 1	Uzbekistan	5:00 PM
Algeria	Austria	8:00 PM
Jordan	Argentina	8:00 PM
2A	2B	1:00 PM
1C	2F	11:00 AM
1E	3ABCDF	2:00 PM
1F	2C	7:00 PM
2E	2I	12:00 PM
1I	3CDFGH	3:00 PM
1A	3CEFHI	7:00 PM
1L	3EHIJK	10:00 PM
1G	3AEHIJ	2:00 PM
1D	3BEFIJ	6:00 PM
1H	2J	1:00 PM
2K	2L	5:00 PM
2B	3EFGIJ	9:00 PM
2D	2G	12:00 PM
1J	2H	4:00 PM
1K	3DEIJL	7:30 PM
W73	W75	11:00 AM
W74	W77	3:00 PM
W76	W78	2:00 PM
W79	W80	6:00 PM
W83	W84	1:00 PM
W81	W82	6:00 PM
W86	W88	10:00 AM
W85	W87	2:00 PM
W89	W90	2:00 PM
W93	W94	1:00 PM
W91	W92	3:00 PM
W95	W96	7:00 PM
W97	W98	1:00 PM
W99	W100	1:00 PM
L101	L102	3:00 PM
W191	W102	1:00 PM`;

const nameMap = {
  "Mexico": "México",
  "South Africa": "Sudáfrica",
  "South Korea": "Corea del Sur",
  "Czechia": "Rep. Checa",
  "Canada": "Canadá",
  "Bosnia": "Bosnia y Herzeg.",
  "United States": "Estados Unidos",
  "Paraguay": "Paraguay",
  "Qatar": "Catar",
  "Switzerland": "Suiza",
  "Haiti": "Haití",
  "Scotland": "Escocia",
  "Brazil": "Brasil",
  "Morocco": "Marruecos",
  "Australia": "Australia",
  "Turkey": "Turquía",
  "Ivory Coast": "Costa de Marfil",
  "Ecuador": "Ecuador",
  "Germany": "Alemania",
  "Curacao": "Curazao",
  "Netherlands": "Países Bajos",
  "Japan": "Japón",
  "Sweden": "Suecia",
  "Tunisia": "Túnez",
  "Saudi Arabia": "Arabia Saudita",
  "Uruguay": "Uruguay",
  "Spain": "España",
  "Cape Verde": "Cabo Verde",
  "Iran": "Irán",
  "New Zealand": "Nueva Zelanda",
  "Belgium": "Bélgica",
  "Egypt": "Egipto",
  "France": "Francia",
  "Senegal": "Senegal",
  "Iraq": "Irak",
  "Norway": "Noruega",
  "Argentina": "Argentina",
  "Algeria": "Argelia",
  "Austria": "Austria",
  "Jordan": "Jordania",
  "Ghana": "Ghana",
  "Panama": "Panamá",
  "England": "Inglaterra",
  "Croatia": "Croacia",
  "Portugal": "Portugal",
  "Congo": "Rep. del Congo",
  "Uzbekistan": "Uzbekistán",
  "Colombia": "Colombia"
};

const placeholderMap = {
  "UEFA D": "Rep. Checa",
  "UEFA A": "Bosnia y Herzeg.",
  "UEFA C": "Turquía",
  "UEFA B": "Suecia",
  "FIFA 2": "Irak",
  "FIFA 1": "Rep. del Congo"
};

const getSpanishName = (name) => {
  if (placeholderMap[name]) return placeholderMap[name];
  return nameMap[name] || name;
};

const lines = rawNewInput.trim().split('\n');
const correctTimes = {};

lines.forEach((line, idx) => {
  const parts = line.split('\t');
  const rawTime = parts[2].trim();
  
  // Parse rawTime to 24h
  const timeRegex = /(\d+):(\d+)\s*(AM|PM)/i;
  const match = rawTime.match(timeRegex);
  if (!match) {
    console.log(`Failed to parse time for line ${idx + 1}: ${rawTime}`);
    return;
  }
  
  let hours = parseInt(match[1]);
  const minutes = match[2];
  const ampm = match[3].toUpperCase();
  
  if (ampm === 'PM' && hours < 12) {
    hours += 12;
  } else if (ampm === 'AM' && hours === 12) {
    hours = 0;
  }
  
  const time24 = `${hours.toString().padStart(2, '0')}:${minutes}`;

  // Find corresponding match ID
  if (idx < 72) {
    // Group stage
    const t1 = getSpanishName(parts[0].trim());
    const t2 = getSpanishName(parts[1].trim());
    const found = calendarMatches.slice(0, 72).find(m => {
      return (m.local === t1 && m.visitor === t2) || (m.local === t2 && m.visitor === t1);
    });
    if (found) {
      correctTimes[found.id] = time24;
    } else {
      console.log(`ERROR: Could not match teams for group line ${idx + 1}: ${parts[0]} vs ${parts[1]}`);
    }
  } else {
    // Knockouts: direct index mapping (index + 1)
    correctTimes[idx + 1] = time24;
  }
});

console.log(`Successfully mapped ${Object.keys(correctTimes).length} / 104 matches!`);

// 1. Update calendarData.js times
const matchesRegex = /(\{[\s\S]*?\})/g;
let updatedCalendarContent = calendarContent.replace(matchesRegex, (block) => {
  const idMatch = block.match(/"id":\s*(\d+)/);
  if (idMatch) {
    const id = parseInt(idMatch[1]);
    if (correctTimes[id]) {
      return block.replace(/"time":\s*"[^"]*"/, `"time": "${correctTimes[id]}"`);
    }
  }
  return block;
});
fs.writeFileSync(calendarPath, updatedCalendarContent, 'utf8');
console.log('Successfully updated calendarData.js times!');

// 2. Synchronize the seeder in AdminPanel.jsx
const adminPath = path.resolve(__dirname, '../src/components/AdminPanel.jsx');
let adminContent = fs.readFileSync(adminPath, 'utf8');

const updatedCalendarMatches = require(calendarPath).calendarMatches;
const groupMatches = updatedCalendarMatches.filter(m => m.round.startsWith('Jornada'));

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
let updatedAdminContent = adminContent.replace(initialMatchesRegex, newInitialMatchesCode);

// 3. UI SORTING EN AdminPanel.jsx
// Target 1: Day matches in calendar tab (around line 1088)
// Target 2: Group matches in matches tab (around line 929)
console.log("Applying UI sorting to AdminPanel.jsx...");
// Calendar tab Day sorting
updatedAdminContent = updatedAdminContent.replace(
  /const\s+dayMatches\s*=\s*matchesByDate\[dateKey\];/,
  'const dayMatches = matchesByDate[dateKey].sort((a, b) => a.time.localeCompare(b.time));'
);

// Matches tab Group sorting
updatedAdminContent = updatedAdminContent.replace(
  /\{phaseMatches\.filter\(m\s*=>\s*\(m\.group\s*\|\|\s*'Sin Grupo'\)\s*===\s*group\)\.map\(m\s*=>\s*\(/,
  "{phaseMatches.filter(m => (m.group || 'Sin Grupo') === group).sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(m => ("
);

fs.writeFileSync(adminPath, updatedAdminContent, 'utf8');
console.log('Successfully updated AdminPanel.jsx seeder and sorting!');

// 4. UI SORTING EN UserPanel.jsx
const userPath = path.resolve(__dirname, '../src/components/UserPanel.jsx');
let userContent = fs.readFileSync(userPath, 'utf8');
console.log("Applying UI sorting to UserPanel.jsx...");

// Predictions tab Group sorting
userContent = userContent.replace(
  /\{phaseMatches\.filter\(m\s*=>\s*\(m\.group\s*\|\|\s*'Sin Grupo'\)\s*===\s*group\)\.map\(m\s*=>\s*\(/,
  "{phaseMatches.filter(m => (m.group || 'Sin Grupo') === group).sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(m => ("
);

// Calendar tab Day sorting
userContent = userContent.replace(
  /const\s+dayMatches\s*=\s*matchesByDate\[dateKey\];/,
  'const dayMatches = matchesByDate[dateKey].sort((a, b) => a.time.localeCompare(b.time));'
);

fs.writeFileSync(userPath, userContent, 'utf8');
console.log('Successfully updated UserPanel.jsx sorting!');
