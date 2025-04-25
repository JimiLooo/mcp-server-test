var FindProxyForURL = function(init, profiles) {
    return function(url, host) {
        "use strict";
        var result = init, scheme = url.substr(0, url.indexOf(":"));
        do {
            if (!profiles[result]) return result;
            result = profiles[result];
            if (typeof result === "function") result = result(url, host, scheme);
        } while (typeof result !== "string" || result.charCodeAt(0) === 43);
        return result;
    };
}("+auto switch", {
    "+auto switch": function(url, host, scheme) {
        "use strict";
        if (/(?:^|\.)tapd\.cn$/.test(host)) return "DIRECT";
        if (/(?:^|\.)58corp\.com$/.test(host)) return "+VPN";
        if (/(?:^|\.)58\.com$/.test(host)) return "+VPN";
        if (/(?:^|\.)caihuoxia\.com$/.test(host)) return "+proxy";
        if (/(?:^|\.)zhuanzhuan\.com$/.test(host)) return "+proxy";
        if (/(?:^|\.)zhuanspirit\.com$/.test(host)) return "+proxy";
        if (/(?:^|\.)zhuanstatic\.com$/.test(host)) return "+proxy";
        if (/(?:^|\.)douyin\.com$/.test(host)) return "+douyin";
        return "+VPN";
    },
    "+VPN": function(url, host, scheme) {
        "use strict";
        if (/^127\.0\.0\.1$/.test(host) || /^::1$/.test(host) || /^localhost$/.test(host)) return "DIRECT";
        return "PROXY 127.0.0.1:7890";
    },
    "+proxy": function(url, host, scheme) {
        "use strict";
        if (/^127\.0\.0\.1$/.test(host) || /^::1$/.test(host) || /^localhost$/.test(host)) return "DIRECT";
        return "PROXY 127.0.0.1:8899";
    },
    "+douyin": function(url, host, scheme) {
        "use strict";
        if (/^127\.0\.0\.1$/.test(host) || /^::1$/.test(host) || /^localhost$/.test(host)) return "DIRECT";
        return "HTTPS 127.0.0.1:6000";
    }
});