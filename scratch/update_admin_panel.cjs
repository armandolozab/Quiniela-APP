const fs = require('fs');
const path = require('path');

const adminPanelPath = path.resolve(__dirname, '../src/components/AdminPanel.jsx');
let content = fs.readFileSync(adminPanelPath, 'utf8');

const newInitialMatches = `    const initialMatches = [
      // JORNADA 1
      M("Mexico", "South Africa", "Jornada 1", "Grupo A", "2026-06-11T13:00"),
      M("South Korea", "Czechia", "Jornada 1", "Grupo A", "2026-06-11T18:00"),
      M("Canada", "Bosnia", "Jornada 1", "Grupo B", "2026-06-12T13:00"),
      M("United States", "Paraguay", "Jornada 1", "Grupo D", "2026-06-12T18:00"),
      M("Qatar", "Switzerland", "Jornada 1", "Grupo B", "2026-06-13T15:00"),
      M("Haiti", "Scotland", "Jornada 1", "Grupo C", "2026-06-13T20:00"),
      M("Brazil", "Morocco", "Jornada 1", "Grupo C", "2026-06-13T18:00"),
      M("Australia", "Turkey", "Jornada 1", "Grupo D", "2026-06-13T21:00"),
      M("Ivory Coast", "Ecuador", "Jornada 1", "Grupo E", "2026-06-14T17:00"),
      M("Germany", "Curacao", "Jornada 1", "Grupo E", "2026-06-14T13:00"),
      M("Netherlands", "Japan", "Jornada 1", "Grupo F", "2026-06-14T16:00"),
      M("Sweden", "Tunisia", "Jornada 1", "Grupo F", "2026-06-14T20:00"),
      M("Saudi Arabia", "Uruguay", "Jornada 1", "Grupo G", "2026-06-15T16:00"),
      M("Spain", "Cape Verde", "Jornada 1", "Grupo G", "2026-06-15T10:00"),
      M("Iran", "New Zealand", "Jornada 1", "Grupo H", "2026-06-15T19:00"),
      M("Belgium", "Egypt", "Jornada 1", "Grupo H", "2026-06-15T15:00"),
      M("France", "Senegal", "Jornada 1", "Grupo I", "2026-06-16T13:00"),
      M("Iraq", "Norway", "Jornada 1", "Grupo I", "2026-06-16T16:00"),
      M("Argentina", "Algeria", "Jornada 1", "Grupo J", "2026-06-16T19:00"),
      M("Austria", "Jordan", "Jornada 1", "Grupo J", "2026-06-16T22:00"),
      M("Ghana", "Panama", "Jornada 1", "Grupo L", "2026-06-17T19:00"),
      M("England", "Croatia", "Jornada 1", "Grupo L", "2026-06-17T16:00"),
      M("Portugal", "Congo", "Jornada 1", "Grupo K", "2026-06-17T13:00"),
      M("Uzbekistan", "Colombia", "Jornada 1", "Grupo K", "2026-06-17T21:00"),

      // JORNADA 2
      M("Czechia", "South Africa", "Jornada 2", "Grupo A", "2026-06-18T13:00"),
      M("Switzerland", "Bosnia", "Jornada 2", "Grupo B", "2026-06-18T15:00"),
      M("Canada", "Qatar", "Jornada 2", "Grupo B", "2026-06-18T18:00"),
      M("Mexico", "South Korea", "Jornada 2", "Grupo A", "2026-06-18T21:00"),
      M("Brazil", "Haiti", "Jornada 2", "Grupo C", "2026-06-19T18:00"),
      M("Scotland", "Morocco", "Jornada 2", "Grupo C", "2026-06-19T16:00"),
      M("Turkey", "Paraguay", "Jornada 2", "Grupo D", "2026-06-19T21:00"),
      M("United States", "Australia", "Jornada 2", "Grupo D", "2026-06-19T13:00"),
      M("Germany", "Ivory Coast", "Jornada 2", "Grupo E", "2026-06-20T16:00"),
      M("Ecuador", "Curacao", "Jornada 2", "Grupo E", "2026-06-20T19:00"),
      M("Netherlands", "Sweden", "Jornada 2", "Grupo F", "2026-06-20T13:00"),
      M("Tunisia", "Japan", "Jornada 2", "Grupo F", "2026-06-20T21:00"),
      M("Uruguay", "Cape Verde", "Jornada 2", "Grupo G", "2026-06-21T16:00"),
      M("Spain", "Saudi Arabia", "Jornada 2", "Grupo G", "2026-06-21T10:00"),
      M("Belgium", "Iran", "Jornada 2", "Grupo H", "2026-06-21T13:00"),
      M("New Zealand", "Egypt", "Jornada 2", "Grupo H", "2026-06-21T19:00"),
      M("Norway", "Senegal", "Jornada 2", "Grupo I", "2026-06-22T18:00"),
      M("France", "Iraq", "Jornada 2", "Grupo I", "2026-06-22T16:00"),
      M("Argentina", "Austria", "Jornada 2", "Grupo J", "2026-06-22T13:00"),
      M("Jordan", "Algeria", "Jornada 2", "Grupo J", "2026-06-22T21:00"),
      M("England", "Ghana", "Jornada 2", "Grupo L", "2026-06-23T16:00"),
      M("Panama", "Croatia", "Jornada 2", "Grupo L", "2026-06-23T19:00"),
      M("Portugal", "Uzbekistan", "Jornada 2", "Grupo K", "2026-06-23T13:00"),
      M("Colombia", "Congo", "Jornada 2", "Grupo K", "2026-06-23T21:00"),

      // JORNADA 3
      M("Scotland", "Brazil", "Jornada 3", "Grupo C", "2026-06-24T16:00"),
      M("Morocco", "Haiti", "Jornada 3", "Grupo C", "2026-06-24T16:00"),
      M("Switzerland", "Canada", "Jornada 3", "Grupo B", "2026-06-24T13:00"),
      M("Bosnia", "Qatar", "Jornada 3", "Grupo B", "2026-06-24T13:00"),
      M("Czechia", "Mexico", "Jornada 3", "Grupo A", "2026-06-24T19:00"),
      M("South Africa", "South Korea", "Jornada 3", "Grupo A", "2026-06-24T19:00"),
      M("Curacao", "Ivory Coast", "Jornada 3", "Grupo E", "2026-06-25T14:00"),
      M("Ecuador", "Germany", "Jornada 3", "Grupo E", "2026-06-25T14:00"),
      M("Japan", "Sweden", "Jornada 3", "Grupo F", "2026-06-25T17:00"),
      M("Tunisia", "Netherlands", "Jornada 3", "Grupo F", "2026-06-25T17:00"),
      M("Turkey", "United States", "Jornada 3", "Grupo D", "2026-06-25T20:00"),
      M("Paraguay", "Australia", "Jornada 3", "Grupo D", "2026-06-25T20:00"),
      M("Norway", "France", "Jornada 3", "Grupo I", "2026-06-26T13:00"),
      M("Senegal", "Iraq", "Jornada 3", "Grupo I", "2026-06-26T13:00"),
      M("Egypt", "Iran", "Jornada 3", "Grupo H", "2026-06-26T19:00"),
      M("New Zealand", "Belgium", "Jornada 3", "Grupo H", "2026-06-26T19:00"),
      M("Cape Verde", "Saudi Arabia", "Jornada 3", "Grupo G", "2026-06-26T16:00"),
      M("Uruguay", "Spain", "Jornada 3", "Grupo G", "2026-06-26T16:00"),
      M("Panama", "England", "Jornada 3", "Grupo L", "2026-06-27T15:00"),
      M("Croatia", "Ghana", "Jornada 3", "Grupo L", "2026-06-27T15:00"),
      M("Algeria", "Austria", "Jornada 3", "Grupo J", "2026-06-27T20:00"),
      M("Jordan", "Argentina", "Jornada 3", "Grupo J", "2026-06-27T20:00"),
      M("Colombia", "Portugal", "Jornada 3", "Grupo K", "2026-06-27T17:00"),
      M("Congo", "Uzbekistan", "Jornada 3", "Grupo K", "2026-06-27T17:00"),
    ];`;

const regex = /const\s+initialMatches\s*=\s*\[[\s\S]*?\];/;
if (!regex.test(content)) {
  console.error("Could not find initialMatches declaration in AdminPanel.jsx");
  process.exit(1);
}

content = content.replace(regex, newInitialMatches);
fs.writeFileSync(adminPanelPath, content, 'utf8');
console.log('src/components/AdminPanel.jsx successfully updated with corrected seeder!');
