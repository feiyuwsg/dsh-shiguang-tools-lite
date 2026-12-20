# 拾光·工具开关（dsh-shiguang-tools-lite）

从 dsh-shiguang-handover 拆出的主格工具按需开关，可单独安装。

## 做什么
- 主格会话（默认预设 xiaoguang）创建时自动挂上 lite 拒绝名单，隐藏浏览器、视频、子代理等重工具
- 工具 main_tools_switch：mode="lite"/"full"/不传查状态；切换从下一次模型步骤生效

## 配置
| 键 | 默认 | 说明 |
| --- | --- | --- |
| presetName | xiaoguang | 只对这个预设挂 lite |
| denyTools | 内置名单 | 自定义要隐藏的工具名数组 |
