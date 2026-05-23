const fs = require('fs');
const path = require('path');

const logPath = 'C:\\Users\\Armando Lap\\.gemini\\antigravity\\brain\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\.system_generated\\logs\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const lines = fs.readFileSync(logPath, 'utf8').split('\n');
lines.forEach((line, index) => {
  if (!line.trim()) return;
  try {
    const data = JSON.parse(line);
    if (data.type === 'USER_INPUT') {
      console.log(`\n--- STEP ${data.step_index} (${data.created_at}) ---`);
      console.log(data.content);
    }
  } catch (e) {
    // Ignore invalid JSON lines
  }
});
