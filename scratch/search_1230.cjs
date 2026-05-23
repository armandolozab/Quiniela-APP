const fs = require('fs');

const logPath = 'C:\\Users\\Armando Lap\\.gemini\\antigravity\\brain\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\.system_generated\\logs\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const lines = fs.readFileSync(logPath, 'utf8').split('\n');
lines.forEach((line, index) => {
  if (!line.trim()) return;
  if (line.includes('12:30') || line.includes('12:30pm')) {
    try {
      const data = JSON.parse(line);
      console.log(`\n--- STEP ${data.step_index} (${data.source}) ---`);
      if (data.content) console.log(data.content.substring(0, 1000));
    } catch (e) {
      // Ignore
    }
  }
});
