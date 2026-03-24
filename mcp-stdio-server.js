// 最简单的 MCP stdio 服务端示例（纯 Node，无需第三方依赖）
// 传输：stdio + 每行一个 JSON-RPC 消息（JSON 内部不包含换行）
// 工具：提供一个名为 `ping` 的 tool，用 tools/call 调用时返回 pong
// 日志：只写 stderr，避免污染 stdout（stdout 必须只输出 MCP 消息）

'use strict';

const readline = require('readline');

const SUPPORTED_PROTOCOL_VERSIONS = ['2025-11-25', '2025-03-26'];

let initialized = false;

function send(message) {
	// stdout 上必须输出“每行一个 JSON 对象”
	process.stdout.write(JSON.stringify(message) + '\n');
}

function sendError(id, code, message, data) {
	const err = { code, message };
	if (data !== undefined) err.data = data;
	send({ jsonrpc: '2.0', id, error: err });
}

function isObject(v) {
	return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function handleInitialize(req) {
	const requested = req?.params?.protocolVersion;
	const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
		? requested
		: SUPPORTED_PROTOCOL_VERSIONS[0];

	// 仅声明我们支持的能力：tools 列表可发现
	return {
		jsonrpc: '2.0',
		id: req.id,
		result: {
			protocolVersion,
			capabilities: {
				tools: { listChanged: true }
			},
			serverInfo: {
				name: 'simple-stdio-server',
				title: 'Simple Stdio MCP Server',
				version: '0.0.1',
				description: 'A minimal MCP server implemented in plain Node.js.'
			},
			instructions: 'Use tools/call to invoke tool `ping`.'
		}
	};
}

function handleToolsList(req) {
	// 根据 MCP 协议格式：result.tools 是工具定义数组
	return {
		jsonrpc: '2.0',
		id: req.id,
		result: {
			tools: [
				{
					name: 'ping',
					title: 'Ping',
					description: 'A simplest tool: returns pong.',
					inputSchema: {
						type: 'object',
						additionalProperties: false
					}
				}
			]
		}
	};
}

function handleToolsCall(req) {
	const toolName = req?.params?.name;
	const args = req?.params?.arguments;

	if (toolName !== 'ping') {
		// 按 MCP 文档示例：unknown tool 用 -32602
		return sendError(req.id, -32602, `Unknown tool: ${toolName}`);
	}

	// ping tool 参数为空对象即可；这里做更宽松校验
	// 兼容客户端可能传入 null/undefined
	if (args == null) {
		// null/undefined 都当作 {}
	} else if (!isObject(args)) {
		return sendError(req.id, -32602, 'Invalid arguments: expected an object');
	}

	send({
		jsonrpc: '2.0',
		id: req.id,
		result: {
			content: [{ type: 'text', text: 'pong' }],
			isError: false
		}
	});
}

const rl = readline.createInterface({
	input: process.stdin,
	crlfDelay: Infinity,
	terminal: false
});

rl.on('line', (line) => {
	const trimmed = line.trim();
	if (!trimmed) return;

	let msg;
	try {
		msg = JSON.parse(trimmed);
	} catch (e) {
		// 无法解析：没有可靠的 id，直接忽略（客户端应当会重试）
		process.stderr.write(`[MCP] invalid JSON: ${e.message}\n`);
		return;
	}

	const method = msg.method;
	const id = msg.id;

	// 调试用：把收到的 method 写入 stderr（不污染 stdout）
	if (typeof method === 'string') {
		process.stderr.write(`[MCP] recv method=${method} id=${String(id)}\n`);
	}

	// 通知：notifications/... 不要求回复
	if (method === 'notifications/initialized') {
		initialized = true;
		return;
	}

	if (method === 'initialize') {
		send(handleInitialize(msg));
		return;
	}

	// 可选 ping：保持连接活性
	if (method === 'ping') {
		send({ jsonrpc: '2.0', id, result: {} });
		return;
	}

	if (method === 'tools/list') {
		if (!initialized) {
			// 未 initialized 时可以拒绝（这里返回一个标准参数错误）
			return sendError(id, -32602, 'Server not initialized yet');
		}
		send(handleToolsList(msg));
		return;
	}

	if (method === 'tools/call') {
		if (!initialized) {
			return sendError(id, -32602, 'Server not initialized yet');
		}
		return handleToolsCall(msg);
	}

	// 未知方法：返回 JSON-RPC 方法不存在错误
	// （如果是通知，一般不会有 id；但这里假设未知 method 来自 request）
	if (id !== undefined) {
		sendError(id, -32601, `Method not found: ${method}`);
	}
});

rl.on('close', () => {
	// 客户端关闭 stdin：退出进程即可
	process.stderr.write('[MCP] stdin closed, exiting.\n');
	process.exit(0);
});

