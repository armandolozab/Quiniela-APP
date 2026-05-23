const fs = require('fs');

const planPath = 'C:\\Users\\Armando Lap\\.gemini\\antigravity\\brain\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\implementation_plan.md';
if (!fs.existsSync(planPath)) {
  console.log('Plan file not found');
  process.exit(1);
}

const content = fs.readFileSync(planPath, 'utf8');
const regex = /\{\s*id:\s*(\d+),\s*round:\s*"([^"]+)",\s*local:\s*"([^"]+)",\s*visitor:\s*"([^"]+)",\s*date:\s*"([^"]+)",\s*time:\s*"([^"]+)"/g;

let match;
const planMatches = [];
while ((match = regex.exec(content)) !== null) {
  planMatches.push({
    id: parseInt(match[1]),
    round: match[2],
    local: match[3],
    visitor: match[4],
    date: match[5],
    time: match[6]
  });
}

console.log(`Found ${planMatches.length} matches in implementation_plan.md`);
console.log('Matches with non-closed hours or unusual times:');
planMatches.forEach(m => {
  const [h, min] = m.time.split(':');
  if (min !== '00') {
    console.log(`ID ${m.id}: ${m.local} vs ${m.visitor} - ${m.time} (${m.round})`);
  }
});
