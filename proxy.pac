const DIRECT = 'DIRECT';
const DEFAULT = 'PROXY 127.0.0.1:7890'; //ClashX
const WHISTLE = 'PROXY 127.0.0.1:8899'; //Web开发
// const MITM = 'PROXY 127.0.0.1:6000'; //抓包

// 扁平化规则列表（顺序决定优先级）
const config = [
	{ proxy: DIRECT, pattern: /^::1$/ },
	{ proxy: DIRECT, pattern: /^127\.0\.0\.1$/ },
	{ proxy: DIRECT, pattern: /^localhost$/ },
	{ proxy: DIRECT, pattern: /\.tapd\.cn$/ },
	{ proxy: DIRECT, pattern: /\.lanhuapp\.com$/ },
	{ proxy: DIRECT, pattern: /\.mdnice\.com$/ },
	{ proxy: DIRECT, pattern: /\.apifox\.com$/ },
	{ proxy: DIRECT, pattern: /\.italent\.com$/ },
	{ proxy: DIRECT, pattern: /\.58corp\.com$/ },
	{ proxy: DIRECT, pattern: /\.qq\.com$/ },

	{ proxy: WHISTLE, pattern: /\.caihuoxia\.com$/ },
	{ proxy: WHISTLE, pattern: /\.zhuanzhuan\.com$/ },
	{ proxy: WHISTLE, pattern: /\.zhuanspirit\.com$/ },
	{ proxy: WHISTLE, pattern: /\.zhuanstatic\.com$/ },
	{ proxy: WHISTLE, pattern: /\.58\.com$/ },
	{ proxy: WHISTLE, pattern: /\.58cdn\.com$/ },

	// { proxy: MITM, pattern: /\.douyin\.com$/ }
];

function FindProxyForURL(url, host) {
	for (let i = 0; i < config.length; i++) {
		if (config[i].pattern.test(host)) {
			return config[i].proxy;
		}
	}
	return DEFAULT; // 默认走 ClashX
}
