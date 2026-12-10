const http = require('http');
const fs = require('fs');
const path = require('path');
const apiHandler = require('./api/notes');

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/notes')) {
    let raw = '';
    req.on('data', chunk => { raw += chunk; });
    req.on('end', async () => {
      req.body = raw;
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (data) => { res.end(JSON.stringify(data)); };
      await apiHandler(req, res);
    });
    return;
  }

  const filePath = path.join(__dirname, 'index.html');
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      return res.end('Server xatosi');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} portida ishga tushdi`);
});
