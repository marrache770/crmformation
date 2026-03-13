const fs = require('fs');

const file = 'c:\\Users\\elior\\.cursor\\projects\\c-Users-elior-Desktop-appformation2026\\agent-transcripts\\4572b6d3-dbeb-4914-8664-8bdc60148d04\\4572b6d3-dbeb-4914-8664-8bdc60148d04.jsonl';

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

const data = fs.readFileSync(file, 'utf8');
const objects = parseJSONL(data);

// Show messages with unicode separators (tool calls)
let count = 0;
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.message && obj.message.content && Array.isArray(obj.message.content)) {
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text) {
        if (item.text.includes('\uFF5C')) {
          count++;
          console.log(`\n=== MSG ${i} (role: ${obj.role}) with tool separator ===`);
          console.log(item.text.substring(0, 1000));
          console.log('\n... (truncated)');
        }
      }
    }
  }
}
console.log(`\nTotal with separators: ${count}`);

// Now look for messages that contain "has been" (file operation confirmations)
let hasBeenCount = 0;
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.message && obj.message.content && Array.isArray(obj.message.content)) {
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text) {
        if (item.text.includes('has been created') || item.text.includes('has been updated') || item.text.includes('has been written')) {
          hasBeenCount++;
          if (hasBeenCount <= 3) {
            console.log(`\n=== MSG ${i} file operation confirmation ===`);
            // Find the confirmation line
            const lines = item.text.split('\n');
            for (const line of lines) {
              if (line.includes('has been')) {
                console.log('  ', line.trim());
              }
            }
          }
        }
      }
    }
  }
}
console.log(`\nTotal with file operation confirmations: ${hasBeenCount}`);

// Search for common tool call format: "Write\n" followed by path
let writePatterns = 0;
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.message && obj.message.content && Array.isArray(obj.message.content)) {
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text) {
        // Look for "write_to_file" or file creation patterns
        const patterns = [
          /The file (.+?) has been (created|updated|written)/g,
          /write_to_file/gi,
          /create_file/gi,
        ];
        for (const pat of patterns) {
          let match;
          while ((match = pat.exec(item.text)) !== null) {
            writePatterns++;
            if (writePatterns <= 20) {
              console.log(`  Pattern: ${match[0].substring(0, 200)}`);
            }
          }
        }
      }
    }
  }
}
console.log(`\nTotal write-related patterns: ${writePatterns}`);

// Check long assistant messages (likely containing file content)
console.log('\n=== Longest assistant messages ===');
const msgLengths = [];
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.role === 'assistant' && obj.message && obj.message.content && Array.isArray(obj.message.content)) {
    let totalLen = 0;
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text) totalLen += item.text.length;
    }
    msgLengths.push({ idx: i, len: totalLen });
  }
}
msgLengths.sort((a, b) => b.len - a.len);
for (let j = 0; j < Math.min(10, msgLengths.length); j++) {
  const { idx, len } = msgLengths[j];
  const obj = objects[idx];
  const text = obj.message.content.map(c => c.text || '').join('');
  console.log(`\n  MSG ${idx} (${len} chars): ${text.substring(0, 200).replace(/\n/g, '\\n')}...`);
}
