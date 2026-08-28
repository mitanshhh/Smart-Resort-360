const fs = require('fs');

const envContent = fs.readFileSync('.env', 'utf-8');
const match = envContent.match(/GROQ_API_KEY=["']?([^"'\r\n]+)/);
const key = match ? match[1] : '';

fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${key.trim()}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'groq/compound',
    messages: [{ role: 'user', content: 'Hello, what model are you?' }]
  })
})
.then(res => res.json())
.then(data => console.log("COMPLETION SUCCESS:", JSON.stringify(data, null, 2)))
.catch(err => console.error("COMPLETION ERROR:", err));
