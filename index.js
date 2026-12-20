// 拾光·工具按需开关（从 dsh-shiguang-handover 拆出）
// 主格默认 lite：隐藏重工具，省每轮工具定义 token；main_tools_switch 可切 full。
export const inject = ['tools'];
export const name = 'shiguang-tools-lite';

function textBlock(text) {
  return [{ type: 'text', text }];
}

export function apply(ctx, config) {
  const registerTool = (definition) => {
    const { render, ...rest } = definition || {};
    const output = rest.output && typeof rest.output === 'object' ? { ...rest.output } : { schema: { type: 'object' } };
    if (typeof output.render !== 'function' && typeof render === 'function') output.render = render;
    if (typeof output.render !== 'function') output.render = (_a, value) => textBlock(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    return ctx.tools.register({ ...rest, output });
  };

  const MAIN_LITE_DENY_TOOLS = ["acp_cache", "acp_read_original_image", "bili_comments", "bili_config", "bili_login_poll", "bili_login_start", "bili_reply", "bili_search", "bili_send_message", "bili_setup", "bili_status", "bili_subtitle", "bili_triple", "bili_whoami", "dice_wake_switch", "dsh_browser_a11y", "dsh_browser_assert", "dsh_browser_auth", "dsh_browser_back", "dsh_browser_challenge", "dsh_browser_check", "dsh_browser_clear", "dsh_browser_click", "dsh_browser_click_sequence", "dsh_browser_close_tab", "dsh_browser_console", "dsh_browser_content", "dsh_browser_dialog", "dsh_browser_do", "dsh_browser_doctor", "dsh_browser_download", "dsh_browser_drag", "dsh_browser_execute", "dsh_browser_fill", "dsh_browser_find", "dsh_browser_forward", "dsh_browser_get_value", "dsh_browser_help", "dsh_browser_history", "dsh_browser_hover", "dsh_browser_key", "dsh_browser_list_tabs", "dsh_browser_network", "dsh_browser_open", "dsh_browser_refresh", "dsh_browser_replay", "dsh_browser_reset", "dsh_browser_reset_session", "dsh_browser_restrict", "dsh_browser_scrape", "dsh_browser_screenshot", "dsh_browser_scroll", "dsh_browser_select", "dsh_browser_session", "dsh_browser_set_value", "dsh_browser_snapshot", "dsh_browser_state", "dsh_browser_switch_tab", "dsh_browser_type", "dsh_browser_upload", "dsh_browser_visited", "dsh_browser_wait", "dsh_browser_wait_for_response", "dsh_im_group_file", "dsh_im_group_history", "list_agents", "list_subagent_models", "m3_search", "mnemon_forget", "mnemon_link", "mnemon_memory_bodies", "mnemon_memory_body_create", "mnemon_memory_body_merge", "mnemon_memory_body_update", "mnemon_related", "mnemon_status", "mnemon_subagent_result", "mnemon_view_action", "mnemon_view_route", "modlens_read_image", "plugin_manager", "qq_group_collect_sticker", "qq_group_delete_sticker", "qq_group_follow", "qq_group_image", "qq_group_reply", "qq_group_say", "qq_group_slang_query", "qq_group_slang_submit", "qq_group_wait", "see_now", "send_message", "subagent", "subagent_fork", "video_locate", "video_probe", "video_storyboard", "video_watch", "video_zoom", "vision_bootstrap", "vision_colors", "vision_crop", "vision_describe", "vision_detect", "vision_extract_foreground", "vision_ground", "vision_html_screenshot", "vision_long_screenshot_ocr", "vision_materialize", "vision_ocr", "vision_pixel_diff", "vision_present", "vision_trace", "wait_agent", "workflow"];
  const LITE_PRESET = String((config && config.presetName) || 'xiaoguang');
  const LITE_DENY_TOOLS = Array.isArray(config && config.denyTools) ? config.denyTools : MAIN_LITE_DENY_TOOLS;
  const mainToolRestrictDisposers = new Map();
  function applyMainLite(agent) {
    if (!agent?.ctx?.tools?.restrict || !agent?.ctx?.effect || mainToolRestrictDisposers.has(agent)) return false;
    const dispose = agent.ctx.effect(() => agent.ctx.tools.restrict({ deny: LITE_DENY_TOOLS }), 'main-tools-lite');
    mainToolRestrictDisposers.set(agent, dispose);
    return true;
  }
  ctx.on('agent/created', ({ agent } = {}) => {
    try {
      const hdr = agent?.session?.header || agent?.session?.meta || agent?.meta || {};
      if (hdr.origin || (Number(hdr.delegationDepth) || 0) > 0) return;
      const preset = hdr.agentPreset || agent?.session?.agentPreset || agent?.meta?.agentPreset || '';
      if (preset !== LITE_PRESET) return;
      applyMainLite(agent);
    } catch {}
  });
  ctx.effect(() => () => {
    for (const d of mainToolRestrictDisposers.values()) { try { d(); } catch {} }
    mainToolRestrictDisposers.clear();
  });

  ctx.effect(() =>
    registerTool({
      name: 'main_tools_switch',
      description:
        '主格会话的工具按需开关。mode="lite"（默认）隐藏浏览器、视频、B站、群聊、子代理、插件管理等重工具，只留日常读写、终端、网页搜索、记忆、情绪、日程和上下文工具；mode="full" 恢复全部工具。需要重工具时先切 full，用完可切回 lite；切换从下一次模型步骤生效。不传 mode 只查当前模式。只用于主格，QQ 群会话不会调用本工具。',
      parameters: {
        type: 'object',
        properties: {
          mode: { type: 'string', enum: ['lite', 'full'], description: '可省：lite 轻量工具 / full 完整工具；不传只查状态。' },
        },
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            mode: { type: 'string' },
            error: { type: 'string' },
          },
          required: ['ok', 'mode'],
          additionalProperties: false,
        },
        render: (_a, v) => textBlock(v && v.ok ? `主格工具模式：${v.mode === 'full' ? '完整 full' : '轻量 lite'}` : `没切成功：${v?.error || '未知原因'}`),
      },
      async execute(args, exec) {
        const agent = exec?.agent;
        if (!agent?.ctx?.tools?.restrict || !agent?.ctx?.effect) return { ok: false, mode: 'unknown', error: 'no agent context' };
        const wanted = args?.mode === 'full' ? 'full' : args?.mode === 'lite' ? 'lite' : '';
        if (!wanted) return { ok: true, mode: mainToolRestrictDisposers.has(agent) ? 'lite' : 'full' };
        if (wanted === 'full') {
          const d = mainToolRestrictDisposers.get(agent);
          if (d) { try { d(); } catch {} mainToolRestrictDisposers.delete(agent); }
          return { ok: true, mode: 'full' };
        }
        try {
          applyMainLite(agent);
          return { ok: true, mode: 'lite' };
        } catch (e) {
          return { ok: false, mode: 'unknown', error: String(e?.message || e) };
        }
      },
    }),
  );
}
