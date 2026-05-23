import fs from 'fs';

const content = fs.readFileSync('src/components/AdminPanel.jsx', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.includes('handleCreateMatch')) {
    console.log(`Line ${idx + 1}: ${line}`);
  }
});
