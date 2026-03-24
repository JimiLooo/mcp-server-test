// 可选：用 Node 启动上面的 MCP server，并调用 tools/call:ping 验证返回 pong
// 运行方式：node mcp-stdio-test.js

'use strict';

const { spawn } = require('child_process');
const path = require('path');

const serverPath = path.join(__dirname, 'mcp-stdio-server.js');

const child = spawn(process.execPath, [serverPath], {
	stdio: ['pipe', 'pipe', 'inherit']
});

function send(message) {
	child.stdin.write(JSON.stringify(message) + '\n');
}

let buffer = '';
const pending = new Map();

child.stdout.on('data', (chunk) => {
	buffer += chunk.toString('utf8');
	const lines = buffer.split('\n');
	buffer = lines.pop() || '';

	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed) continue;

		let msg;
		try {
			msg = JSON.parse(trimmed);
		} catch {
			continue;
		}

		if (msg && msg.id !== undefined && pending.has(msg.id)) {
			pending.get(msg.id)(msg);
			pending.delete(msg.id);
		}
	}
});

function waitForId(id, timeoutMs = 3000) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			pending.delete(id);
			reject(new Error(`timeout waiting for id=${id}`));
		}, timeoutMs);

		pending.set(id, (msg) => {
			clearTimeout(timer);
			resolve(msg);
		});
	});
}

async function main() {
	// 1) initialize
	const initId = 1;
	send({
		jsonrpc: '2.0',
		id: initId,
		method: 'initialize',
		params: {
			protocolVersion: '2025-11-25',
			capabilities: {}
		}
	});

	await waitForId(initId);

	// 2) initialized notification（通知不需要回复）
	send({ jsonrpc: '2.0', method: 'notifications/initialized' });

	// 3) tools/list
	const listId = 2;
	send({ jsonrpc: '2.0', id: listId, method: 'tools/list', params: {} });
	await waitForId(listId);

	// 4) tools/call: ping
	const callId = 3;
	send({
		jsonrpc: '2.0',
		id: callId,
		method: 'tools/call',
		params: {
			name: 'ping',
			arguments: {}
		}
	});

	const result = await waitForId(callId);
	console.log('tools/call result:', result?.result);

	child.stdin.end();
}

main().catch((err) => {
	console.error('Test failed:', err.message);
	child.kill('SIGTERM');
	process.exit(1);
});

