function FindProxyForURL(url, host) {
	var scheme = url.substring(0, url.indexOf(':'));
	console.log(url);

	function isLocalHost(host) {
		return /^127\.0\.0\.1$/.test(host) || /^::1$/.test(host) || /^localhost$/.test(host);
	}

	function getVPN() {
		if (isLocalHost(host)) return 'DIRECT';
		return 'PROXY 127.0.0.1:7890';
	}

	function getProxy() {
		if (isLocalHost(host)) return 'DIRECT';
		return 'PROXY 127.0.0.1:8899';
	}

	function getDouyin() {
		if (isLocalHost(host)) return 'DIRECT';
		return 'HTTPS 127.0.0.1:6000';
	}

	if (/(?:^|\.)tapd\.cn$/.test(host)) return 'DIRECT';
	if (/(?:^|\.)lanhuapp\.com$/.test(host)) return 'DIRECT';

	if (/(?:^|\.)58corp\.com$/.test(host)) return getVPN();
	if (/(?:^|\.)58\.com$/.test(host)) return getVPN();

	if (/(?:^|\.)caihuoxia\.com$/.test(host)) return getProxy();
	if (/(?:^|\.)zhuanzhuan\.com$/.test(host)) return getProxy();
	if (/(?:^|\.)zhuanspirit\.com$/.test(host)) return getProxy();
	if (/(?:^|\.)zhuanstatic\.com$/.test(host)) return getProxy();

	if (/(?:^|\.)douyin\.com$/.test(host)) return getDouyin();

	return getVPN(); // 默认全部走 VPN
}
