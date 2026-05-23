const fs = require('fs');

const logPath = 'C:\\Users\\Armando Lap\\.gemini\\antigravity\\brain\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\.system_generated\\logs\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const lines = fs.readFileSync(logPath, 'utf8').split('\n');
lines.forEach((line) => {
  if (!line.trim()) return;
  try {
    const data = JSON.parse(line);
    if (data.tool_calls) {
      data.tool_calls.forEach(tc => {
        if (tc.name === 'write_to_file' && tc.args && tc.args.CodeContent && tc.args.CodeContent.includes('calendarMatches')) {
          console.log(`\n================ FOUND AT STEP ${data.step_index} ================`);
          console.log(tc.args.CodeContent.substring(0, 2000));
        }
      });
    }
  } catch (e) {
    // Ignore
  }
});
