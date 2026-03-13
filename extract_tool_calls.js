const fs = require('fs');

const files = [
  'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\4572b6d3-dbeb-4914-8664-8bdc60148d04\\4572b6d3-dbeb-4914-8664-8bdc60148d04.jsonl'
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

const data = fs.readFileSync(files[0], 'utf8');
const objects = parseJSONL(data);

// Find ALL assistant messages that contain tool separator tokens or "Write" or "StrReplace"
let count = 0;
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.role === 'assistant' && obj.message && obj.message.content) {
    const content = obj.message.content;
    if (Array.isArray(content)) {
      for (const item of content) {
        if (item.type === 'text' && item.text) {
          const text = item.text;
          // Look for tool call patterns
          if (text.includes('tool') && (text.includes('Write') || text.includes('write_to_file') || text.includes('create_file') || text.includes('edit_file') || text.includes('StrReplace') || text.includes('search_replace'))) {
            count++;
            if (count <= 5) {
              // Show the pattern around tool calls
              const idx = text.indexOf('Write');
              const idx2 = text.indexOf('StrReplace');
              const idx3 = text.indexOf('search_replace');
              const idx4 = text.indexOf('write_to_file');
              const idx5 = text.indexOf('edit_file');
              const relevantIdx = [idx, idx2, idx3, idx4, idx5].filter(x => x >= 0);
              for (const ri of relevantIdx) {
                const start = Math.max(0, ri - 100);
                const end = Math.min(text.length, ri + 300);
                console.log(`\n--- Message ${i}, tool call at pos ${ri} ---`);
                console.log(text.substring(start, end).replace(/\n/g, '\\n'));
                console.log('...');
              }
            }
          }
        }
      }
    }
  }
}
console.log(`\nTotal messages with tool patterns: ${count}`);

// Also check for the special unicode separator patterns
let sepCount = 0;
for (const obj of objects) {
  if (obj.role === 'assistant' && obj.message && obj.message.content) {
    const content = obj.message.content;
    if (Array.isArray(content)) {
      for (const item of content) {
        if (item.type === 'text' && item.text && item.text.includes('\u{FF5C}')) {
          sepCount++;
        }
      }
    }
  }
}
console.log(`Messages with unicode separators: ${sepCount}`);
