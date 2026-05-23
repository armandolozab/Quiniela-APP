// Comprehensive map mapping normalized country names to their ISO 2-letter codes
export const countryToCode = {
  "mexico": "mx",
  "southafrica": "za", "sudafrica": "za",
  "southkorea": "kr", "coreadelsur": "kr", "corea": "kr",
  "czechia": "cz", "czechrepublic": "cz", "republicacheca": "cz", "chequia": "cz", "repcheca": "cz",
  "canada": "ca",
  "bosnia": "ba", "bosniayherzegovina": "ba", "bosniayherzeg": "ba",
  "unitedstates": "us", "estadosunidos": "us", "eeuu": "us", "usa": "us",
  "paraguay": "py",
  "qatar": "qa", "catar": "qa",
  "switzerland": "ch", "suiza": "ch",
  "brazil": "br", "brasil": "br",
  "morocco": "ma", "marruecos": "ma",
  "haiti": "ht",
  "scotland": "gb-sct", "escocia": "gb-sct",
  "australia": "au",
  "turkey": "tr", "turquia": "tr",
  "germany": "de", "alemania": "de",
  "curacao": "cw", "curazao": "cw",
  "netherlands": "nl", "paisesbajos": "nl", "holanda": "nl",
  "japan": "jp", "japon": "jp",
  "ivorycoast": "ci", "costademarfil": "ci",
  "ecuador": "ec",
  "sweden": "se", "suecia": "se",
  "tunisia": "tn", "tunez": "tn",
  "spain": "es", "espana": "es",
  "capeverde": "cv", "caboverde": "cv",
  "belgium": "be", "belgica": "be",
  "egypt": "eg", "egipto": "eg",
  "saudiarabia": "sa", "arabiasaudita": "sa", "arabiasaudi": "sa",
  "uruguay": "uy",
  "iran": "ir",
  "newzealand": "nz", "nuevazelanda": "nz", "nuevazelandia": "nz",
  "france": "fr", "francia": "fr",
  "senegal": "sn",
  "iraq": "iq", "irak": "iq",
  "norway": "no", "noruega": "no",
  "argentina": "ar",
  "algeria": "dz", "argelia": "dz",
  "austria": "at",
  "jordan": "jo", "jordania": "jo",
  "portugal": "pt",
  "congo": "cg", "repdelcongo": "cg", "republicadelcongo": "cg",
  "england": "gb-eng", "inglaterra": "gb-eng",
  "croatia": "hr", "croacia": "hr",
  "ghana": "gh",
  "panama": "pa",
  "uzbekistan": "uz",
  "colombia": "co",
  "italy": "it", "italia": "it",
  "chile": "cl",
  "peru": "pe",
  "venezuela": "ve",
  "bolivia": "bo",
  "camerun": "cm", "cameroon": "cm",
  "nigeria": "ng",
  "honduras": "hn",
  "costarica": "cr",
  "elsalvador": "sv",
  "guatemala": "gt",
  "cuba": "cu",
  "jamaica": "jm"
};

// Dictionary mapping country ISO codes to Spanish Names
export const codeToSpanishName = {
  "mx": "México",
  "za": "Sudáfrica",
  "kr": "Corea del Sur",
  "cz": "Rep. Checa",
  "ca": "Canadá",
  "ba": "Bosnia y Herzeg.",
  "us": "Estados Unidos",
  "py": "Paraguay",
  "qa": "Catar",
  "ch": "Suiza",
  "br": "Brasil",
  "ma": "Marruecos",
  "ht": "Haití",
  "gb-sct": "Escocia",
  "au": "Australia",
  "tr": "Turquía",
  "de": "Alemania",
  "cw": "Curazao",
  "nl": "Países Bajos",
  "jp": "Japón",
  "ci": "Costa de Marfil",
  "ec": "Ecuador",
  "se": "Suecia",
  "tn": "Túnez",
  "sa": "Arabia Saudita",
  "uy": "Uruguay",
  "es": "España",
  "cv": "Cabo Verde",
  "be": "Bélgica",
  "eg": "Egipto",
  "ir": "Irán",
  "nz": "Nueva Zelanda",
  "fr": "Francia",
  "sn": "Senegal",
  "iq": "Irak",
  "no": "Noruega",
  "ar": "Argentina",
  "dz": "Argelia",
  "at": "Austria",
  "jo": "Jordania",
  "pt": "Portugal",
  "cg": "Rep. del Congo",
  "gb-eng": "Inglaterra",
  "hr": "Croacia",
  "gh": "Ghana",
  "pa": "Panamá",
  "uz": "Uzbekistán",
  "co": "Colombia"
};

// Helper to translate any team name to Spanish using ISO matching
export const getSpanishName = (name) => {
  if (!name || name === "TBD") return name;
  const code = getCountryCode(name);
  return codeToSpanishName[code] || name;
};

// Returns a list of standardized English team names for selectors if needed
export const countryList = [
  "Argentina", "Australia", "Austria", "Belgium", "Bosnia", "Brazil", "Canada", "Cape Verde",
  "Colombia", "Congo", "Croatia", "Curacao", "Czechia", "Ecuador", "Egypt", "England",
  "France", "Germany", "Ghana", "Haiti", "Iran", "Iraq", "Ivory Coast", "Japan", "Jordan",
  "Mexico", "Morocco", "Netherlands", "New Zealand", "Norway", "Panama", "Paraguay",
  "Portugal", "Qatar", "Saudi Arabia", "Scotland", "Senegal", "South Africa", "South Korea",
  "Spain", "Sweden", "Switzerland", "Tunisia", "Turkey", "United States", "Uruguay", "Uzbekistan"
];

// Helper to clean and normalize a string to match our dictionary keys
export const getCountryCode = (countryName) => {
  if (!countryName) return null;
  const cleaned = countryName
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // removes accents (e.g. é -> e, á -> a, ó -> o, ñ -> n)
    .replace(/[^a-z0-9]/g, ""); // keep only alphanumeric characters (removes dots, spaces, dashes)
    
  return countryToCode[cleaned] || null;
};

export const getFlagUrl = (countryName) => {
  const code = getCountryCode(countryName);
  if (!code) {
    // Return a universal fallback image (UN flag or globe icon) if code is not found
    return `https://flagcdn.com/32x24/un.png`;
  }
  return `https://flagcdn.com/32x24/${code}.png`;
};

