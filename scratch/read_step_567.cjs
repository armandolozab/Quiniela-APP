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
    if (data.step_index >= 561 && data.step_index <= 567) {
      console.log(`\n================ STEP ${data.step_index} (${data.source}) ================`);
      if (data.content) console.log(data.content.substring(0, 1500));
      if (data.tool_calls) console.log('Tool Calls:', JSON.stringify(data.tool_calls, null, 2));
    }
  } catch (e) {
    // Ignore
  }
});
