const fs = require('fs');
const path = require('path');

const logPath = 'C:\\\\Users\\\\Armando Lap\\\\.gemini\\\\antigravity\\\\brain\\\\a6cdc0fa-e254-475d-a90d-944a20a67c4f\\\\.system_generated\\\\logs\\\\transcript.jsonl';
if (!fs.existsSync(logPath)) {
  console.log('Log file not found');
  process.exit(1);
}

const targetSteps = [462, 464, 706];
const lines = fs.readFileSync(logPath, 'utf8').split('\n');
lines.forEach((line) => {
  if (!line.trim()) return;
  try {
    const data = JSON.parse(line);
    if (targetSteps.includes(data.step_index)) {
      console.log(`\n================= STEP ${data.step_index} (${data.type}) =================`);
      if (data.tool_calls) {
        data.tool_calls.forEach(tc => {
          console.log(`Tool call: ${tc.name} on ${tc.args && tc.args.TargetFile}`);
          if (tc.name === 'replace_file_content') {
            console.log(`--- TARGET ---`);
            console.log(tc.args.TargetContent);
            console.log(`--- REPLACEMENT ---`);
            console.log(tc.args.ReplacementContent);
          } else if (tc.name === 'multi_replace_file_content') {
            let chunks = tc.args.ReplacementChunks;
            if (typeof chunks === 'string') {
              chunks = JSON.parse(chunks);
            }
            chunks.forEach((c, idx) => {
              console.log(`\nChunk ${idx} (lines ${c.StartLine}-${c.EndLine}):`);
              console.log(`--- TARGET ---`);
              console.log(c.TargetContent);
              console.log(`--- REPLACEMENT ---`);
              console.log(c.ReplacementContent);
            });
          }
        });
      }
    }
  } catch (e) {
    // Ignore
  }
});
