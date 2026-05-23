import { calendarMatches } from '../src/utils/calendarData.js';
import { getCountryCode, countryList } from '../src/utils/flags.js';
import { getTeamGroup } from '../src/utils/matchFallback.js';

// Function to find the English canonical name for a Spanish name
const getEnglishName = (spanishName) => {
  if (!spanishName) return "";
  const code = getCountryCode(spanishName);
  if (!code) return spanishName;
  const eng = countryList.find(c => getCountryCode(c) === code);
  return eng || spanishName;
};

// Filter only Group Stage matches (Jornada 1, 2, 3)
const groupMatches = calendarMatches.filter(m => 
  m.round === "Jornada 1" || m.round === "Jornada 2" || m.round === "Jornada 3"
);

console.log(`Found ${groupMatches.length} group stage matches.`);

const formatted = groupMatches.map(m => {
  const localEng = getEnglishName(m.local);
  const visitorEng = getEnglishName(m.visitor);
  const group = getTeamGroup(localEng) || getTeamGroup(visitorEng) || "Grupo ?";
  const dateTime = `${m.date}T${m.time}`;
  return `      M("${localEng}", "${visitorEng}", "${m.round}", "${group}", "${dateTime}"),`;
});

console.log("Generated initialMatches array:\n");
console.log(formatted.join("\n"));
