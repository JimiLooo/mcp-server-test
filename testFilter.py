from mitmproxy import http
import json


def response(flow: http.HTTPFlow):
    if "aweme/v1/web/comment/list" in flow.request.url:
        # 解码响应数据
        data = flow.response.content.decode("utf-8")
        # 将字符串解析为字典
        data_dict = json.loads(data)
        # 获取评论列表
        comments = data_dict.get("comments", [])
        # 过滤出IP为北京的评论
        beijing_comments = [
            comment
            for comment in comments
            if comment.get("ip_label", "").startswith("北京")
        ]
        # 更新响应数据
        data_dict["comments"] = beijing_comments
        # 将字典转换为 JSON 字符串
        new_data = json.dumps(data_dict)
        # 将 JSON 字符串转换为字节类型
        flow.response.content = new_data.encode("utf-8")
