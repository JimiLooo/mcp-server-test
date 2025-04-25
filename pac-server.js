const http = require('http');
const fs = require('fs');
const path = require('path');

const PAC_FILE = '/Users/jimi/Desktop/My/my-mitproxy/proxy.pac';
const PORT = 6001;

let pacContent = fs.readFileSync(PAC_FILE, 'utf8');

// 热更新：监听文件变化
fs.watchFile(PAC_FILE, () => {
	console.log('[PAC] Reloading PAC file...');
	pacContent = fs.readFileSync(PAC_FILE, 'utf8');
});

http
	.createServer((req, res) => {
		if (req.url === '/proxy.pac') {
			res.writeHead(200, {
				'Content-Type': 'application/x-ns-proxy-autoconfig'
			});
			res.end(pacContent);
			console.log('[PAC] Served PAC to', req.connection.remoteAddress);
		} else {
			res.writeHead(404);
			res.end('Not Found');
		}
	})
	.listen(PORT, '127.0.0.1', () => {
		console.log(`[PAC] Server running at http://127.0.0.1:${PORT}/proxy.pac`);
	});
