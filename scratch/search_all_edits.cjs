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
    if (data.step_index >= 390 && data.step_index <= 745) {
      if (data.tool_calls) {
        data.tool_calls.forEach(tc => {
          if (tc.name === 'replace_file_content' || tc.name === 'multi_replace_file_content' || tc.name === 'write_to_file') {
            const targetFile = tc.args && tc.args.TargetFile;
            if (targetFile && (targetFile.includes('UserPanel.jsx') || targetFile.includes('AdminPanel.jsx') || targetFile.includes('index.css'))) {
              console.log(`\n================= STEP ${data.step_index} (${data.type}) =================`);
              console.log(`Tool call: ${tc.name} on ${targetFile}`);
              if (tc.name === 'replace_file_content') {
                console.log(`TargetContent (first 200 chars):\n${tc.args.TargetContent.substring(0, 200)}...\n`);
                console.log(`ReplacementContent (first 200 chars):\n${tc.args.ReplacementContent.substring(0, 200)}...\n`);
              } else if (tc.name === 'multi_replace_file_content') {
                tc.args.ReplacementChunks.forEach((c, idx) => {
                  console.log(`Chunk ${idx} (lines ${c.StartLine}-${c.EndLine}):\n--- TARGET ---\n${c.TargetContent.substring(0, 200)}...\n--- REPLACEMENT ---\n${c.ReplacementContent.substring(0, 200)}...\n`);
                });
              } else {
                console.log(`Write file content length: ${tc.args.CodeContent.length}`);
              }
            }
          }
        });
      }
    }
  } catch (e) {
    // Ignore
  }
});
