export const getTeamGroup = (teamName) => {
  const t = teamName?.trim();
  if (["Mexico", "South Africa", "South Korea", "Czechia"].includes(t)) return "Grupo A";
  if (["Canada", "Bosnia", "Qatar", "Switzerland"].includes(t)) return "Grupo B";
  if (["Brazil", "Morocco", "Haiti", "Scotland"].includes(t)) return "Grupo C";
  if (["United States", "Paraguay", "Australia", "Turkey"].includes(t)) return "Grupo D";
  if (["Germany", "Curacao", "Ivory Coast", "Ecuador"].includes(t)) return "Grupo E";
  if (["Netherlands", "Japan", "Sweden", "Tunisia"].includes(t)) return "Grupo F";
  if (["Spain", "Cape Verde", "Saudi Arabia", "Uruguay"].includes(t)) return "Grupo G";
  if (["Belgium", "Egypt", "Iran", "New Zealand"].includes(t)) return "Grupo H";
  if (["France", "Senegal", "Iraq", "Norway"].includes(t)) return "Grupo I";
  if (["Argentina", "Algeria", "Austria", "Jordan"].includes(t)) return "Grupo J";
  if (["Portugal", "Congo", "Uzbekistan", "Colombia"].includes(t)) return "Grupo K";
  if (["England", "Croatia", "Ghana", "Panama"].includes(t)) return "Grupo L";
  return "";
};

export const getMatchFallbackDate = (local, visitor, round) => {
  if (round !== "Jornada 1" && round !== "Jornada 2" && round !== "Jornada 3") return "";
  
  const l = local?.trim();
  const v = visitor?.trim();

  // Helper helper
  const hasTeams = (t1, t2) => (l === t1 && v === t2) || (l === t2 && v === t1);

  if (round === "Jornada 1") {
    if (hasTeams("Mexico", "South Africa") || hasTeams("South Korea", "Czechia") || hasTeams("Spain", "Cape Verde") || hasTeams("Saudi Arabia", "Uruguay")) return "2026-06-11T12:00";
    if (hasTeams("Canada", "Bosnia") || hasTeams("Qatar", "Switzerland") || hasTeams("Belgium", "Egypt") || hasTeams("Iran", "New Zealand")) return "2026-06-12T12:00";
    if (hasTeams("Brazil", "Morocco") || hasTeams("Haiti", "Scotland") || hasTeams("France", "Senegal") || hasTeams("Iraq", "Norway")) return "2026-06-13T12:00";
    if (hasTeams("United States", "Paraguay") || hasTeams("Australia", "Turkey") || hasTeams("Argentina", "Algeria") || hasTeams("Austria", "Jordan")) return "2026-06-14T12:00";
    if (hasTeams("Germany", "Curacao") || hasTeams("Ivory Coast", "Ecuador") || hasTeams("Portugal", "Congo") || hasTeams("Uzbekistan", "Colombia")) return "2026-06-15T12:00";
    if (hasTeams("Netherlands", "Japan") || hasTeams("Sweden", "Tunisia") || hasTeams("England", "Croatia") || hasTeams("Ghana", "Panama")) return "2026-06-16T12:00";
  }

  if (round === "Jornada 2") {
    if (hasTeams("Czechia", "South Africa") || hasTeams("Mexico", "South Korea") || hasTeams("Spain", "Saudi Arabia") || hasTeams("Uruguay", "Cape Verde")) return "2026-06-17T12:00";
    if (hasTeams("Switzerland", "Bosnia") || hasTeams("Canada", "Qatar") || hasTeams("Belgium", "Iran") || hasTeams("New Zealand", "Egypt")) return "2026-06-18T12:00";
    if (hasTeams("Scotland", "Morocco") || hasTeams("Brazil", "Haiti") || hasTeams("France", "Iraq") || hasTeams("Norway", "Senegal")) return "2026-06-19T12:00";
    if (hasTeams("Turkey", "Paraguay") || hasTeams("United States", "Australia") || hasTeams("Argentina", "Austria") || hasTeams("Jordan", "Algeria")) return "2026-06-20T12:00";
    if (hasTeams("Germany", "Ivory Coast") || hasTeams("Ecuador", "Curacao") || hasTeams("Portugal", "Uzbekistan") || hasTeams("Colombia", "Congo")) return "2026-06-21T12:00";
    if (hasTeams("Netherlands", "Sweden") || hasTeams("Tunisia", "Japan") || hasTeams("England", "Ghana") || hasTeams("Panama", "Croatia")) return "2026-06-22T12:00";
  }

  if (round === "Jornada 3") {
    if (hasTeams("Czechia", "Mexico") || hasTeams("South Africa", "South Korea") || hasTeams("Cape Verde", "Saudi Arabia") || hasTeams("Uruguay", "Spain")) return "2026-06-23T18:00";
    if (hasTeams("Switzerland", "Canada") || hasTeams("Bosnia", "Qatar") || hasTeams("Egypt", "Iran") || hasTeams("New Zealand", "Belgium")) return "2026-06-24T18:00";
    if (hasTeams("Scotland", "Brazil") || hasTeams("Morocco", "Haiti") || hasTeams("Norway", "France") || hasTeams("Senegal", "Iraq")) return "2026-06-25T18:00";
    if (hasTeams("Turkey", "United States") || hasTeams("Paraguay", "Australia") || hasTeams("Algeria", "Austria") || hasTeams("Jordan", "Argentina")) return "2026-06-26T18:00";
    if (hasTeams("Curacao", "Ivory Coast") || hasTeams("Ecuador", "Germany") || hasTeams("Colombia", "Portugal") || hasTeams("Congo", "Uzbekistan")) return "2026-06-27T18:00";
    if (hasTeams("Japan", "Sweden") || hasTeams("Tunisia", "Netherlands") || hasTeams("Panama", "England") || hasTeams("Croatia", "Ghana")) return "2026-06-28T18:00";
  }

  return "";
};

export const enrichMatch = (m) => {
  if (!m) return m;
  const enriched = { ...m };
  if (!enriched.group && enriched.round?.startsWith("Jornada")) {
    enriched.group = getTeamGroup(enriched.local) || getTeamGroup(enriched.visitor);
  }
  if (!enriched.date && enriched.round?.startsWith("Jornada")) {
    enriched.date = getMatchFallbackDate(enriched.local, enriched.visitor, enriched.round);
  }
  return enriched;
};
