# API Reference - Vibe Coder

All endpoints return JSON or Server-Sent Events (SSE).

## Endpoints

### POST /api/build

Start a new app build with a natural language prompt.

**Request:**

```bash
curl -X POST http://localhost:3001/api/build \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Build a React todo app with localStorage"}'
```

**Request Body:**

```json
{
  "prompt": "Build a React todo app with localStorage"
}
```

**Response Type:** Server-Sent Events (text/event-stream)

Streams JSON events until completion. Example flow:

```
data: {"type":"init","buildId":"build-1709632000000-abc123","message":"Build started"}

data: {"type":"iteration_start","iteration":1,"message":"Starting iteration 1..."}

data: {"type":"amp_event","event":{"type":"text","content":"📋 PLANNING..."}}

data: {"type":"completion_check","isComplete":false,"score":45,"testsPass":false,"feedback":"Fix failing tests. "}

data: {"type":"success","download":"/downloads/project-1709632000000.zip","message":"Build complete!"}

data: [DONE]
```

**Event Types:**

| Type | Fields | Description |
|------|--------|-------------|
| `init` | `buildId`, `message` | Build initialized |
| `iteration_start` | `iteration`, `message` | New iteration started |
| `amp_event` | `event` | Raw Amp SDK event (text, tool_call, etc.) |
| `completion_check` | `isComplete`, `score`, `testsPass`, `feedback`, `features` | Quality check result |
| `success` | `download`, `projectDir`, `message` | Build complete with download link |
| `error` | `message` | Build failed |
| `max_iterations` | `message` | Max iterations reached |

**Example JavaScript:**

```javascript
const response = await fetch('http://localhost:3001/api/build', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    prompt: 'Build a React todo app' 
  }),
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');

  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const dataStr = line.slice(6);
      if (dataStr === '[DONE]') {
        console.log('Build complete!');
        break;
      }

      try {
        const event = JSON.parse(dataStr);
        console.log('Event:', event);
        
        if (event.download) {
          console.log('Download link:', event.download);
          // Show download button
        }
      } catch (e) {
        // Skip parse errors
      }
    }
  }
}
```

**Example Python:**

```python
import requests
import json

url = 'http://localhost:3001/api/build'
payload = {'prompt': 'Build a React app'}

response = requests.post(url, json=payload, stream=True)

for line in response.iter_lines():
    if line.startswith(b'data: '):
        data_str = line[6:].decode('utf-8')
        if data_str == '[DONE]':
            print('Build complete!')
            break
        
        try:
            event = json.loads(data_str)
            print(f"Event: {event['type']}")
            if event.get('download'):
                print(f"Download: {event['download']}")
        except json.JSONDecodeError:
            pass
```

### GET /downloads/:filename

Download a completed project zip.

**Request:**

```bash
curl -O http://localhost:3001/downloads/project-1709632000000.zip
```

**Response:** Binary zip file

**Status Codes:**
- `200` - File found and downloaded
- `404` - File not found

### GET /api/status/:buildId

Get build status (future feature).

**Request:**

```bash
curl http://localhost:3001/api/status/build-1709632000000-abc123
```

**Response:**

```json
{
  "buildId": "build-1709632000000-abc123",
  "status": "pending",
  "message": "Status tracking coming soon"
}
```

### GET /api/health

Health check endpoint.

**Request:**

```bash
curl http://localhost:3001/api/health
```

**Response:**

```json
{
  "status": "ok",
  "timestamp": "2024-03-06T10:30:00.000Z"
}
```

## Error Handling

### HTTP Errors

```
400 Bad Request       - Missing required fields (e.g., prompt)
404 Not Found         - Download file doesn't exist
500 Internal Error    - Server-side issue
```

**Example Error:**

```bash
$ curl -X POST http://localhost:3001/api/build \
  -H "Content-Type: application/json" \
  -d '{}'

# Returns:
# 400 Bad Request
# {"error":"Prompt required"}
```

### Build Errors

Errors during build are sent as SSE events:

```
data: {"type":"error","message":"Amp API unavailable"}
data: [DONE]
```

Your client should handle these gracefully.

## Rate Limiting

Current version: **No rate limiting**

Future: Add per-IP or per-user limits to prevent abuse.

## Authentication

Current version: **No authentication**

Future: JWT tokens for user accounts and build history.

## Webhooks

Not yet implemented. Future feature for notifications.

## SDK Integration

To use Vibe Coder from your own app:

### Node.js/TypeScript

```typescript
import axios from 'axios';

async function buildApp(prompt: string) {
  const response = await axios.post('http://localhost:3001/api/build', 
    { prompt },
    { responseType: 'stream' }
  );

  response.data.on('data', (chunk: Buffer) => {
    const lines = chunk.toString().split('\n');
    lines.forEach((line) => {
      if (line.startsWith('data: ')) {
        const event = JSON.parse(line.slice(6));
        console.log(event);
      }
    });
  });
}

buildApp('Build a React app');
```

### Python

```python
import requests

def build_app(prompt):
    url = 'http://localhost:3001/api/build'
    response = requests.post(url, json={'prompt': prompt}, stream=True)
    
    for line in response.iter_lines():
        if line.startswith(b'data: '):
            event = json.loads(line[6:])
            print(event)

build_app('Build a React app')
```

## Limitations

- **Max file size:** No limit (depends on disk space)
- **Max build time:** ~10 minutes per build (configurable)
- **Concurrent builds:** Unlimited (each gets own temp dir)
- **Max iterations:** 5 per build (configurable)
- **Temp storage:** `/tmp/vibe-builds/` (auto-cleanup recommended)

## Future APIs

Planned endpoints:

```
GET    /api/builds              # List all builds
GET    /api/builds/:id          # Get build details
DELETE /api/builds/:id          # Delete a build
POST   /api/builds/:id/cancel   # Cancel in-progress build
GET    /api/stats               # Usage statistics
POST   /api/templates           # Get project templates
```

---

For examples and integration guides, see [DEVELOPMENT.md](./DEVELOPMENT.md).
