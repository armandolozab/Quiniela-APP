import fs from 'fs';

const content = fs.readFileSync('src/components/AdminPanel.jsx', 'utf8');

// Find all matches of word boundaries with "handle[A-Za-z0-9_]*"
const handleRegex = /\bhandle[A-Za-z0-9_]*\b/g;
const matches = content.match(handleRegex) || [];
const uniqueHandles = [...new Set(matches)];

console.log("Unique handles found in AdminPanel.jsx:");
uniqueHandles.forEach(h => {
  // Check if it is defined in the file
  const isDefined = content.includes(`const ${h} =`) || content.includes(`function ${h}`) || content.includes(`let ${h} =`);
  console.log(`- ${h}: ${isDefined ? 'DEFINED' : 'NOT DEFINED'}`);
});
