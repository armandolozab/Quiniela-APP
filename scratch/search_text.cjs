const fs = require('fs');
const path = require('path');

const logPath = 'C:\\\\Users\\\\Armando Lap\\\\.gemini\\\\antigravity\\\\brain\\\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\\\.system_generated\\\\logs\\\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const lines = fs.readFileSync(logPath, 'utf8').split('\n');
lines.forEach((line) => {
  if (!line.trim()) return;
  try {
    const data = JSON.parse(line);
    if (data.step_index >= 397 && data.step_index <= 415 && data.source === 'MODEL' && data.type === 'PLANNER_RESPONSE') {
      console.log(`\n================= MODEL STEP ${data.step_index} =================`);
      console.log(data.content.substring(0, 1000));
    }
  } catch (e) {
    // Ignore
  }
});
