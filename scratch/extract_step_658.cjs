const fs = require('fs');
const path = require('path');

const logPath = 'C:\\\\Users\\\\Armando Lap\\\\.gemini\\\\antigravity\\\\brain\\\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\\\.system_generated\\\\logs\\\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const lines = fs.readFileSync(logPath, 'utf8').split('\n');
let code = null;
lines.forEach((line) => {
  if (!line.trim()) return;
  try {
    const data = JSON.parse(line);
    if (data.step_index === 658) {
      if (data.tool_calls) {
        data.tool_calls.forEach(tc => {
          if (tc.name === 'write_to_file' && tc.args && tc.args.CodeContent) {
            code = tc.args.CodeContent;
          }
        });
      }
    }
  } catch (e) {
    // Ignore
  }
});

if (code) {
  fs.writeFileSync('scratch/calendar_matches_extracted.cjs', code, 'utf8');
  console.log('Extracted code to scratch/calendar_matches_extracted.cjs successfully!');
} else {
  console.log('Step 658 code not found');
}
