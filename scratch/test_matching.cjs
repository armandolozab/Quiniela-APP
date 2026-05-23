const fs = require('fs');
const path = require('path');

const calendarPath = path.resolve(__dirname, '../src/utils/calendarData.js');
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
Jordan	Argentina	8:00 PM`;

const nameMap = {
  // English to Spanish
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

// Also let's define placeholders from our previous sequence check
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
const mappedMatches = [];
const missingLines = [];

lines.forEach((line, idx) => {
  const parts = line.split('\t');
  const t1 = getSpanishName(parts[0].trim());
  const t2 = getSpanishName(parts[1].trim());
  const rawTime = parts[2].trim();
  
  // Find a match in calendarMatches where local = t1 and visitor = t2, OR local = t2 and visitor = t1
  // We only look at group stage matches (id 1 to 72)
  const found = calendarMatches.slice(0, 72).filter(m => {
    return (m.local === t1 && m.visitor === t2) || (m.local === t2 && m.visitor === t1);
  });
  
  if (found.length === 1) {
    mappedMatches.push({
      lineIdx: idx + 1,
      inputTeams: `${parts[0].trim()} vs ${parts[1].trim()}`,
      matchId: found[0].id,
      matchTeams: `${found[0].local} vs ${found[0].visitor}`,
      rawTime: rawTime
    });
  } else {
    missingLines.push({
      lineIdx: idx + 1,
      inputTeams: `${parts[0].trim()} vs ${parts[1].trim()}`,
      foundCount: found.length
    });
  }
});

console.log(`Successfully mapped: ${mappedMatches.length} / 72`);
console.log(`Failed to map: ${missingLines.length}`);
if (missingLines.length > 0) {
  console.log("Missing lines:", JSON.stringify(missingLines, null, 2));
} else {
  console.log("All group matches mapped perfectly!");
}
