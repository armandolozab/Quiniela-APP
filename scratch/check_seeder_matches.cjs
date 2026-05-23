const fs = require('fs');

// We have the calendarMatches from the plan:
const planPath = 'C:\\Users\\Armando Lap\\.gemini\\antigravity\\brain\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\implementation_plan.md';
const content = fs.readFileSync(planPath, 'utf8');
const regex = /\{\s*id:\s*(\d+),\s*round:\s*"([^"]+)",\s*local:\s*"([^"]+)",\s*visitor:\s*"([^"]+)",\s*date:\s*"([^"]+)",\s*time:\s*"([^"]+)"/g;

let match;
const calendarMatches = [];
while ((match = regex.exec(content)) !== null) {
  calendarMatches.push({
    id: parseInt(match[1]),
    round: match[2],
    local: match[3],
    visitor: match[4],
    date: match[5],
    time: match[6]
  });
}

// We want to verify that J1, J2, and J3 matches in calendarMatches have matching entries in the seeder.
// Let's filter calendarMatches for those that belong to group phase (J1, J2, J3)
const groupMatches = calendarMatches.filter(m => m.round.startsWith('Jornada'));
console.log(`Total group stage matches in calendarMatches: ${groupMatches.length}`);

// We also need to map the Spanish team names to the English team names used in the seeder.
// Let's see the mapping in flags.js:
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
  "Croacia": "Croacia", // wait, Croacia or Croatia in English? Let's check AdminPanel.jsx. It says "Croatia" in M("England","Croatia",...)
  "Croatia": "Croatia",
  "Portugal": "Portugal",
  "Rep. del Congo": "Congo",
  "Uzbekistán": "Uzbekistan",
  "Colombia": "Colombia"
};

// Standard English names for the seeder
const getEnglishSeederName = (spa) => {
  if (spa === "Croacia") return "Croatia";
  return spanishToEnglish[spa] || spa;
};

// Generate the initialMatches code for AdminPanel.jsx
console.log("\n--- GENERATED initialMatches for AdminPanel.jsx ---");
const groupsMap = {
  // Let's figure out groups by looking at the current seeder groups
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

const seederLines = [];
groupMatches.forEach((m, idx) => {
  const engLocal = getEnglishSeederName(m.local);
  const engVisitor = getEnglishSeederName(m.visitor);
  const group = groupsMap[engLocal] || "Grupo TBD";
  const dateISO = `${m.date}T${m.time}`;
  const comment = idx === 0 ? "      // JORNADA 1\n" : (idx === 24 ? "\n      // JORNADA 2\n" : (idx === 48 ? "\n      // JORNADA 3\n" : ""));
  seederLines.push(`${comment}      M("${engLocal}", "${engVisitor}", "${m.round}", "${group}", "${dateISO}"),`);
});

console.log(seederLines.join("\n"));
