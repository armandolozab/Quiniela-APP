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
    if ([302, 308].includes(data.step_index)) {
      console.log(`\n================= STEP ${data.step_index} =================`);
      if (data.tool_calls) {
        data.tool_calls.forEach(tc => {
          console.log(`Tool: ${tc.name}`);
          if (tc.args && tc.args.ReplacementContent) {
            console.log(tc.args.ReplacementContent.substring(0, 2000));
          }
        });
      }
    }
  } catch (e) {
    // Ignore
  }
});
