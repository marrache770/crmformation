const fs = require('fs');

const files = [
  'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\4572b6d3-dbeb-4914-8664-8bdc60148d04\\4572b6d3-dbeb-4914-8664-8bdc60148d04.jsonl',
  'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\8bf5b3d0-35a1-45c9-8088-6fce21f9c530\\8bf5b3d0-35a1-45c9-8088-6fce21f9c530.jsonl'
];

function parseJSONL(data) {
  const results = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = 0;
  let foundStart = false;

  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') {
      if (depth === 0) { start = i; foundStart = true; }
      depth++;
    }
    if (ch === '}') {
      depth--;
      if (depth === 0 && foundStart) {
        const jsonStr = data.substring(start, i + 1);
        try {
          const obj = JSON.parse(jsonStr);
          results.push(obj);
        } catch(e) {
          // skip unparseable
        }
        foundStart = false;
      }
    }
  }
  return results;
}

for (let f = 0; f < files.length; f++) {
  console.log(`\n========== TRANSCRIPT ${f + 1} ==========`);
  const data = fs.readFileSync(files[f], 'utf8');
  const objects = parseJSONL(data);
  console.log(`Total JSON objects: ${objects.length}`);

  const writes = [];
  const strReplaces = [];

  for (const obj of objects) {
    if (obj.role === 'assistant' && obj.message && obj.message.content) {
      const content = obj.message.content;
      if (Array.isArray(content)) {
        for (const item of content) {
          const name = item.name || (item.function && item.function.name) || '';
          let args = item.input || item.arguments || (item.function && item.function.arguments);
          if (typeof args === 'string') {
            try { args = JSON.parse(args); } catch(e) { continue; }
          }
          if (!args) continue;

          if (name === 'Write' && args.path) {
            writes.push({ path: args.path, contents: args.contents });
          }
          if (name === 'StrReplace' && args.path) {
            strReplaces.push({
              path: args.path,
              old_string: args.old_string,
              new_string: args.new_string,
              replace_all: args.replace_all || false
            });
          }
        }
      }
    }
  }

  console.log(`\nWrite operations: ${writes.length}`);
  const uniquePaths = [...new Set(writes.map(w => w.path))];
  uniquePaths.forEach((p, i) => console.log(`  ${i + 1}. ${p}`));

  console.log(`\nStrReplace operations: ${strReplaces.length}`);
  const replPaths = [...new Set(strReplaces.map(r => r.path))];
  replPaths.forEach((p, i) => console.log(`  ${i + 1}. ${p}`));

  // Also check for subagent transcripts
  const subagentFiles = [];
  for (const obj of objects) {
    if (obj.role === 'assistant' && obj.message && obj.message.content) {
      const content = obj.message.content;
      if (Array.isArray(content)) {
        for (const item of content) {
          const name = item.name || '';
          let args = item.input || {};
          if (name === 'Task' && args.prompt) {
            console.log(`\n  [Subagent Task found: "${(args.description || 'no desc').substring(0, 50)}"]`);
          }
        }
      }
    }
  }
}
