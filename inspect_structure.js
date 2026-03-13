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
        } catch(e) {}
        foundStart = false;
      }
    }
  }
  return results;
}

const data = fs.readFileSync(files[0], 'utf8');
const objects = parseJSONL(data);

// Show all content types found
const contentTypes = new Set();
const toolNames = new Set();
const roles = new Map();

for (const obj of objects) {
  const role = obj.role;
  roles.set(role, (roles.get(role) || 0) + 1);
  
  if (obj.message && obj.message.content) {
    const content = obj.message.content;
    if (Array.isArray(content)) {
      for (const item of content) {
        contentTypes.add(item.type);
        if (item.name) toolNames.add(item.name);
        if (item.toolName) toolNames.add(item.toolName);
        if (item.function && item.function.name) toolNames.add(item.function.name);
      }
    }
  }
}

console.log('Roles:', Object.fromEntries(roles));
console.log('Content types:', [...contentTypes]);
console.log('Tool names:', [...toolNames]);

// Show a sample of each content type
for (const obj of objects) {
  if (obj.role === 'assistant' && obj.message && obj.message.content) {
    const content = obj.message.content;
    if (Array.isArray(content)) {
      for (const item of content) {
        if (item.type !== 'text') {
          console.log('\n--- Non-text item sample ---');
          console.log('Type:', item.type);
          console.log('Keys:', Object.keys(item));
          // Print without contents to avoid huge output
          const sample = { ...item };
          if (sample.input && sample.input.contents) {
            sample.input = { ...sample.input, contents: '[TRUNCATED - ' + sample.input.contents.length + ' chars]' };
          }
          console.log(JSON.stringify(sample).substring(0, 500));
          break;
        }
      }
    }
  }
}

// Also check if text content contains tool call patterns
let textWithWrite = 0;
for (const obj of objects) {
  if (obj.message && obj.message.content) {
    const content = obj.message.content;
    if (Array.isArray(content)) {
      for (const item of content) {
        if (item.type === 'text' && item.text && item.text.includes('Write')) {
          textWithWrite++;
        }
      }
    }
  }
}
console.log('\nText items mentioning "Write":', textWithWrite);

// Check tool role messages
for (const obj of objects) {
  if (obj.role === 'tool') {
    console.log('\n--- Tool result sample ---');
    console.log('Keys:', Object.keys(obj));
    console.log('Message keys:', obj.message ? Object.keys(obj.message) : 'no message');
    if (obj.message && obj.message.content) {
      const c = obj.message.content;
      if (Array.isArray(c) && c.length > 0) {
        console.log('First content item type:', c[0].type, 'keys:', Object.keys(c[0]));
      }
    }
    break;
  }
}
