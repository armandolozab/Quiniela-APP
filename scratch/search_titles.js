import fs from 'fs';
import path from 'path';

const files = [
  'src/App.jsx',
  'src/components/Login.jsx',
  'src/components/UserPanel.jsx',
  'src/components/AdminPanel.jsx',
  'index.html'
];

files.forEach(f => {
  const absPath = path.resolve(f);
  if (fs.existsSync(absPath)) {
    const content = fs.readFileSync(absPath, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
      if (line.toLowerCase().includes('quiniela')) {
        console.log(`${f}:${idx + 1}: ${line.trim()}`);
      }
    });
  }
});
