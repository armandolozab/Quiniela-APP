const fs = require('fs');
const path = require('path');

const rawInput = `Team 1	Team 2	Match #	Hora
Mexico	South Africa	1	1:00 PM
South Korea	UEFA D	2	8:00 PM
Canada	UEFA A	3	1:00 PM
United States	Paraguay	4	7:00 PM
Qatar	Switzerland	8	1:00 PM
Brazil	Morocco	7	4:00 PM
Haiti	Scotland	5	7:00 PM
Australia	UEFA C	6	9:00 PM
Germany	Curacao	10	11:00 AM
Netherlands	Japan	11	2:00 PM
Ivory Coast	Ecuador	9	5:00 PM
UEFA B	Tunisia	12	8:00 PM
Spain	Cape Verde	14	10:00 PM
Belgium	Egypt	16	1:00 PM
Saudi Arabia	Uruguay	13	4:00 PM
Iran	New Zealand	15	7:00 PM
France	Senegal	17	1:00 PM
FIFA 2	Norway	18	4:00 PM
Argentina	Algeria	19	7:00 PM
Austria	Jordan	20	9:00 PM
Portugal	FIFA 1	23	11:00 AM
England	Croatia	21	2:00 PM
Ghana	Panama	22	5:00 PM
Uzbekistan	Colombia	24	8:00 PM
UEFA D	South Africa	25	10:00 PM
Switzerland	UEFA A	26	1:00 PM
Canada	Qatar	27	4:00 PM
Mexico	South Korea	28	7:00 PM
United States	Australia	32	1:00 PM
Scotland	Morocco	30	4:00 PM
Brazil	Haiti	29	7:00 PM
UEFA C	Paraguay	31	9:00 PM
Netherlands	UEFA B	35	11:00 AM
Germany	Ivory Coast	33	2:00 PM
Ecuador	Curacao	34	6:00 PM
Tunisia	Japan	36	9:00 PM
Spain	Saudi Arabia	38	10:00 PM
Belgium	Iran	39	1:00 PM
Uruguay	Cape Verde	37	4:00 PM
New Zealand	Egypt	40	7:00 PM
Argentina	Austria	43	11:00 AM
France	FIFA 2	42	3:00 PM
Norway	Senegal	41	6:00 PM
Jordan	Algeria	44	9:00 PM
Portugal	Uzbekistan	47	11:00 AM
England	Ghana	45	2:00 PM
Panama	Croatia	46	5:00 PM
Colombia	FIFA 1	48	8:00 PM
Switzerland	Canada	51	1:00 PM
UEFA A	Qatar	52	1:00 PM
Scotland	Brazil	49	4:00 PM
Morocco	Haiti	50	4:00 PM
UEFA D	Mexico	53	7:00 PM
South Africa	South Korea	54	7:00 PM
Curacao	Ivory Coast	55	2:00 PM
Ecuador	Germany	56	2:00 PM
Japan	UEFA B	57	5:00 PM
Tunisia	Netherlands	58	5:00 PM
UEFA C	United States	59	8:00 PM
Paraguay	Australia	60	8:00 PM
Norway	France	61	1:00 PM
Senegal	FIFA 2	62	1:00 PM
Cape Verde	Saudi Arabia	65	6:00 PM
Uruguay	Spain	66	6:00 PM
Egypt	Iran	63	9:00 PM
New Zealand	Belgium	64	9:00 PM
Panama	England	67	3:00 PM
Croatia	Ghana	68	3:00 PM
Colombia	Portugal	71	5:00 PM
FIFA 1	Uzbekistan	72	5:00 PM
Algeria	Austria	69	8:00 PM
Jordan	Argentina	70	8:00 PM
2A	2B	73	1:00 PM
1C	2F	76	11:00 AM
1E	3ABCDF	74	2:00 PM
1F	2C	75	7:00 PM
2E	2I	78	12:00 PM
1I	3CDFGH	77	3:00 PM
1A	3CEFHI	79	7:00 PM
1L	3EHIJK	80	10:00 PM
1G	3AEHIJ	82	2:00 PM
1D	3BEFIJ	81	6:00 PM
1H	2J	84	1:00 PM
2K	2L	83	5:00 PM
2B	3EFGIJ	85	9:00 PM
2D	2G	88	12:00 PM
1J	2H	86	4:00 PM
1K	3DEIJL	87	7:30 PM
W73	W75	90	11:00 AM
W74	W77	89	3:00 PM
W76	W78	91	2:00 PM
W79	W80	92	6:00 PM
W83	W84	93	1:00 PM
W81	W82	94	6:00 PM
W86	W88	95	10:00 AM
W85	W87	96	2:00 PM
W89	W90	97	2:00 PM
W93	W94	98	1:00 PM
W91	W92	99	3:00 PM
W95	W96	100	7:00 PM
W97	W98	101	1:00 PM
W99	W100	102	1:00 PM
L101	L102	103	3:00 PM
W191	W102	104	1:00 PM`;

const lines = rawInput.trim().split('\n');
const matchTimes = {};

lines.forEach((line, idx) => {
  if (idx === 0) return; // Header
  const parts = line.split('\t');
  if (parts.length < 4) {
    console.log(`Skipping line: ${line}`);
    return;
  }
  const matchNum = parseInt(parts[2].trim());
  const rawTime = parts[3].trim();
  
  // Convert 12h time to 24h string
  // Format is "H:MM AM/PM" or "H:MM:SS" or similar
  const timeRegex = /(\d+):(\d+)\s*(AM|PM)/i;
  const match = rawTime.match(timeRegex);
  if (!match) {
    console.log(`Failed to parse time for match ${matchNum}: ${rawTime}`);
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
  matchTimes[matchNum] = time24;
});

console.log(`Parsed ${Object.keys(matchTimes).length} matches:`);
console.log(JSON.stringify(matchTimes, null, 2));

// Check if any match from 1 to 104 is missing
const missing = [];
for (let i = 1; i <= 104; i++) {
  if (!matchTimes[i]) {
    missing.push(i);
  }
}
console.log(`Missing matches: ${missing.join(', ')}`);
