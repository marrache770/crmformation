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

// Collect ALL text from ALL assistant messages
const allAssistantTexts = [];
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.role === 'assistant' && obj.message && obj.message.content) {
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text) {
        allAssistantTexts.push({ idx: i, text: item.text });
      }
    }
  }
}

console.log(`Total assistant text items: ${allAssistantTexts.length}`);

// Extract all code blocks
const codeBlocks = [];
for (const { idx, text } of allAssistantTexts) {
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const lang = match[1];
    const code = match[2];
    // Look for file path context before the code block
    const beforeBlock = text.substring(Math.max(0, match.index - 500), match.index);
    
    // Try to find a file path reference near the code block
    const pathPatterns = [
      /(?:file|fichier|path|dans)\s+[`"]?([^\s`"]+\.(tsx?|jsx?|ts|css|html|json|sql|env|js))[`"]?/gi,
      /`([^\s`]+\.(tsx?|jsx?|ts|css|html|json|sql|env|js))`/g,
      /([a-zA-Z]:\\[^\s]+\.(tsx?|jsx?|ts|css|html|json|sql|env|js))/g,
      /(src\/[^\s`"]+\.(tsx?|jsx?|ts|css|html|json|sql))/g,
      /(supabase\/[^\s`"]+\.(tsx?|jsx?|ts|sql))/g,
    ];
    
    let filePath = null;
    for (const pat of pathPatterns) {
      pat.lastIndex = 0;
      let pm;
      while ((pm = pat.exec(beforeBlock)) !== null) {
        filePath = pm[1] || pm[0];
      }
    }
    
    if (code.length > 20) {
      codeBlocks.push({
        msgIdx: idx,
        lang,
        filePath,
        codeLength: code.length,
        codePreview: code.substring(0, 150).replace(/\n/g, '\\n'),
        code
      });
    }
  }
}

console.log(`\nCode blocks found: ${codeBlocks.length}`);
for (const block of codeBlocks) {
  console.log(`\n  MSG ${block.msgIdx} | lang: ${block.lang} | path: ${block.filePath || 'UNKNOWN'} | ${block.codeLength} chars`);
  console.log(`  Preview: ${block.codePreview.substring(0, 200)}`);
}

// Now look at how files are referenced in <think> blocks and normal text
// Check for "... lines not shown ..." pattern which indicates truncated Read results
let readResults = 0;
for (const { idx, text } of allAssistantTexts) {
  const match = text.match(/\.\.\. (\d+) lines not shown/);
  if (match) {
    readResults++;
    if (readResults <= 5) {
      // This message contains a file read result
      console.log(`\n=== MSG ${idx} has truncated read result (${match[1]} lines hidden) ===`);
      console.log(text.substring(0, 500).replace(/\n/g, '\\n'));
    }
  }
}
console.log(`\nMessages with truncated reads: ${readResults}`);

// Also look for user messages with tool results 
// (file contents that the assistant read)
const userTexts = [];
for (let i = 0; i < objects.length; i++) {
  const obj = objects[i];
  if (obj.role === 'user' && obj.message && obj.message.content) {
    for (const item of obj.message.content) {
      if (item.type === 'text' && item.text && item.text.length > 500) {
        // Check if it contains file content (tool result)
        if (item.text.includes('LINE_NUMBER|') || item.text.includes('import ') || item.text.includes('export ')) {
          userTexts.push({ idx: i, text: item.text, len: item.text.length });
        }
      }
    }
  }
}
console.log(`\nUser messages with potential file content: ${userTexts.length}`);
for (const ut of userTexts.slice(0, 5)) {
  console.log(`  MSG ${ut.idx}: ${ut.len} chars - ${ut.text.substring(0, 200).replace(/\n/g, '\\n')}...`);
}
