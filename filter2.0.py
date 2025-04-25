from mitmproxy import http
import json
import datetime

# 定义时间范围（以天为单位），可以根据需要进行调整
TIME_RANGE_DAYS = 500  # 例如：1 天内的评论


def response(flow: http.HTTPFlow):
    if "aweme/v1/web/comment/list" in flow.request.url:
        # 解码响应数据
        data = flow.response.content.decode("utf-8")
        # 将字符串解析为字典
        data_dict = json.loads(data)
        # 获取评论列表
        comments = data_dict.get("comments", [])
        # 获取当前日期和时间范围
        now = datetime.datetime.now()
        time_threshold = now - datetime.timedelta(days=TIME_RANGE_DAYS)
        # 过滤出IP为北京且在指定时间范围内的评论
        filtered_comments = [
            comment
            for comment in comments
            if comment.get("ip_label", "").startswith("北京")
            and datetime.datetime.fromtimestamp(comment.get("create_time", 0))
            >= time_threshold
        ]
        # 更新响应数据
        data_dict["comments"] = filtered_comments
        # 将字典转换为 JSON 字符串
        new_data = json.dumps(data_dict)
        # 将 JSON 字符串转换为字节类型
        flow.response.content = new_data.encode("utf-8")

    if "api/sns/v5/note/comment/list" in flow.request.url:
        # 解码响应数据
        data = flow.response.content.decode("utf-8")
        data_dict = json.loads(data)

        # 获取评论列表
        comments = data_dict.get("data", {}).get("comments", [])
        now = datetime.datetime.now()
        time_threshold = now - datetime.timedelta(days=TIME_RANGE_DAYS)

        # 过滤：IP为“北京”，评论时间在范围内
        filtered_comments = [
            comment
            for comment in comments
            if comment.get("ip_location", "").startswith("北京")
            and datetime.datetime.fromtimestamp(comment.get("time", 0))
            >= time_threshold
        ]

        # 更新评论列表
        data_dict["data"]["comments"] = filtered_comments

        # 重新编码并写入响应
        new_data = json.dumps(data_dict, ensure_ascii=False)
        flow.response.content = new_data.encode("utf-8")

    if "api/sns/v6/homefeed" in flow.request.pretty_url:
        try:
            data = json.loads(flow.response.text)
            print(11111)
            # 检查结构并过滤
            if "data" in data:
                original_items = data["data"]

                # 过滤出 comments_count 大于 0 的帖子
                filtered_items = [
                    item for item in original_items if item.get("comments_count", 0) > 0
                ]
                print(22222)
                # 更新数据
                data["data"] = filtered_items
                flow.response.text = json.dumps(data)
                print(
                    f"✅ 已过滤掉 {len(original_items) - len(filtered_items)} 条无评论的帖子"
                )
        except Exception as e:
            print(f"❌ 处理 homefeed 接口时出错: {e}")
