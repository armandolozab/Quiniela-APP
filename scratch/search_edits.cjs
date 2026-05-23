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
    if ([462, 464, 702, 706].includes(data.step_index)) {
      console.log(`\n================= STEP ${data.step_index} =================`);
      if (data.tool_calls) {
        data.tool_calls.forEach(tc => {
          console.log(`Tool call: ${tc.name} on ${tc.args && tc.args.TargetFile}`);
          if (tc.name === 'replace_file_content') {
            console.log(`TargetContent:\n${tc.args.TargetContent}\n`);
            console.log(`ReplacementContent:\n${tc.args.ReplacementContent}\n`);
          } else if (tc.name === 'multi_replace_file_content') {
            tc.args.ReplacementChunks.forEach((c, idx) => {
              console.log(`Chunk ${idx} (lines ${c.StartLine}-${c.EndLine}):\n--- TARGET ---\n${c.TargetContent}\n--- REPLACEMENT ---\n${c.ReplacementContent}\n`);
            });
          }
        });
      }
    }
  } catch (e) {
    // Ignore
  }
});
