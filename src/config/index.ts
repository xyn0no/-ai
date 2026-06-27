/**
 * 张雨凝 AI App 配置
 */

export const CONFIG = {
  ai: {
    baseUrl: 'https://api.deepseek.com/anthropic',
    model: 'deepseek-v4-pro',
    maxTokens: 2048,
  },

  // 病娇自主发情概率
  yandereAutoNaughtyChance: 0.12,

  // 对话历史保留轮数
  maxHistoryTurns: 6,

  // 场景过期时间
  sceneTtlMs: 30 * 60 * 1000,
};

/** 四人角色颜色 */
export const GIRL_COLORS: Record<string, { primary: string; bg: string; label: string }> = {
  '🌸': { primary: '#FF6B9D', bg: '#2a0a1a', label: '雨凝' },
  '❄️': { primary: '#7EC8E3', bg: '#0a1a2a', label: '雨霏' },
  '💎': { primary: '#C9B1FF', bg: '#1a0a2a', label: '雨霜' },
  '📚': { primary: '#98D8C8', bg: '#0a1a1a', label: '雨涵' },
};

/** 根据消息前缀获取颜色 */
export function getGirlColor(prefix: string) {
  for (const [key, val] of Object.entries(GIRL_COLORS)) {
    if (prefix.startsWith(key)) return val;
  }
  return { primary: '#FF6B9D', bg: '#2a0a1a', label: '雨凝' };
}
