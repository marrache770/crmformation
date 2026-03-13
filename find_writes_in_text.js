const fs = require('fs');

const files = [
  'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\4572b6d3-dbeb-4914-8664-8bdc60148d04\\4572b6d3-dbeb-4914-8664-8bdc60148d04.jsonl',
  'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\4572b6d3-dbeb-4914-8664-8bdc60148d04\\subagents\\b330e597-93d5-460e-bd82-5dc9f9101bff.jsonl',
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
        } catch(e) {}
        foundStart = false;
      }
    }
  }
  return results;
}

for (let f = 0; f < files.length; f++) {
  console.log(`\n========== FILE ${f + 1}: ${files[f].split('\\').pop()} ==========`);
  let data;
  try {
    data = fs.readFileSync(files[f], 'utf8');
  } catch(e) {
    console.log('Could not read file:', e.message);
    continue;
  }
  const objects = parseJSONL(data);
  console.log(`Objects: ${objects.length}`);

  // Collect all content types
  const types = new Set();
  const roles = {};
  for (const obj of objects) {
    roles[obj.role] = (roles[obj.role] || 0) + 1;
    if (obj.message && obj.message.content && Array.isArray(obj.message.content)) {
      for (const item of obj.message.content) {
        types.add(item.type);
      }
    }
  }
  console.log('Roles:', JSON.stringify(roles));
  console.log('Content types:', [...types]);

  // Find text content with file paths
  for (const obj of objects) {
    if (obj.role === 'assistant' && obj.message && obj.message.content) {
      const content = obj.message.content;
      if (Array.isArray(content)) {
        for (const item of content) {
          if (item.type === 'text' && item.text) {
            // Look for file write patterns
            if (item.text.includes('.tsx') || item.text.includes('.ts') || item.text.includes('vite.config')) {
              // Show first 200 chars of matching text
              const preview = item.text.substring(0, 300).replace(/\n/g, '\\n');
              console.log(`\n  [Text with file ref]: ${preview}...`);
            }
          }
        }
      }
    }
  }
}
