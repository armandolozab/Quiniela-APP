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

const lines = rawNewInput.trim().split('\n');

console.log(`Number of lines in user input: ${lines.length}`);
console.log(`Number of matches in calendarMatches: ${calendarMatches.length}`);

// Compare each line with calendarMatches in order
lines.forEach((line, idx) => {
  const parts = line.split('\t');
  const local = parts[0].trim();
  const visitor = parts[1].trim();
  const rawTime = parts[2].trim();
  
  const m = calendarMatches[idx];
  if (!m) {
    console.log(`Line ${idx + 1} has no matching index in calendarMatches!`);
    return;
  }
  
  console.log(`${idx + 1}: Input[${local} vs ${visitor}] | Calendar[${m.local} vs ${m.visitor}] ID=${m.id}`);
});
