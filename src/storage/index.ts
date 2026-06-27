/**
 * 本地存储封装 (AsyncStorage)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const KEYS = {
  API_KEY: 'yuning_api_key',
  API_BASE_URL: 'yuning_api_base_url',
  CHAT_HISTORY: 'yuning_chat_history',       // 旧版（群聊），保留兼容
  SETTINGS: 'yuning_settings',
  MEMORY: 'yuning_memory',                   // 旧版（群聊）
};

// ========== 安全存储（API密钥） ==========

export async function getApiKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEYS.API_KEY);
  } catch {
    return null;
  }
}

export async function setApiKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(KEYS.API_KEY, key);
}

export async function getApiBaseUrl(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEYS.API_BASE_URL);
  } catch {
    return null;
  }
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await SecureStore.setItemAsync(KEYS.API_BASE_URL, url);
}

// ========== 聊天 ID ==========

export type ChatId = 'yuning' | 'yufei' | 'yushuang' | 'yuhan' | 'group';

export const CHAT_META: Record<ChatId, { emoji: string; name: string; subtitle: string; color: string }> = {
  yuning:   { emoji: '🌸', name: '雨凝', subtitle: '你的病娇女友', color: '#FF6B9D' },
  yufei:    { emoji: '❄️', name: '雨霏', subtitle: '你的清纯学妹', color: '#7EC8E3' },
  yushuang: { emoji: '💎', name: '雨霜', subtitle: '你的高冷美人', color: '#C9B1FF' },
  yuhan:    { emoji: '📚', name: '雨涵', subtitle: '你的文学少女', color: '#98D8C8' },
  group:    { emoji: '👥', name: '四人聊天群', subtitle: '姐妹们都在', color: '#FF4088' },
};

function historyKey(chatId: ChatId): string {
  return `yuning_hist_${chatId}`;
}

// ========== 聊天历史（分聊天） ==========

export interface HistoryTurn {
  user: string;
  assistant: string;
  time: string;
}

export async function getChatHistory(chatId?: ChatId): Promise<HistoryTurn[]> {
  const cid = chatId || 'group';
  try {
    const raw = await AsyncStorage.getItem(historyKey(cid));
    if (raw) return JSON.parse(raw);
    // 兼容旧版：从 yuning_chat_history 迁移到 group
    if (cid === 'group') {
      const oldRaw = await AsyncStorage.getItem(KEYS.CHAT_HISTORY);
      return oldRaw ? JSON.parse(oldRaw) : [];
    }
    return [];
  } catch {
    return [];
  }
}

export async function saveChatHistory(history: HistoryTurn[], chatId?: ChatId): Promise<void> {
  const cid = chatId || 'group';
  const trimmed = history.slice(-50);
  await AsyncStorage.setItem(historyKey(cid), JSON.stringify(trimmed));
}

/** 清空指定聊天记录 */
export async function clearChatHistory(chatId?: ChatId): Promise<void> {
  const cid = chatId || 'group';
  await AsyncStorage.removeItem(historyKey(cid));
}

/** 获取所有聊天的最后一条消息（用于首页预览） */
export async function getChatPreviews(): Promise<Array<{ chatId: ChatId; lastMsg: string; lastTime: string }>> {
  const ids: ChatId[] = ['yuning', 'yufei', 'yushuang', 'yuhan', 'group'];
  const results: Array<{ chatId: ChatId; lastMsg: string; lastTime: string }> = [];
  for (const cid of ids) {
    const hist = await getChatHistory(cid);
    if (hist.length > 0) {
      const last = hist[hist.length - 1];
      results.push({ chatId: cid, lastMsg: last.assistant || last.user, lastTime: last.time });
    } else {
      results.push({ chatId: cid, lastMsg: '', lastTime: '' });
    }
  }
  return results;
}

// ========== 长期记忆（分聊天） ==========

function memoryKey(chatId: ChatId): string {
  return `yuning_mem_${chatId}`;
}

export async function getMemory(chatId?: ChatId): Promise<string> {
  const cid = chatId || 'group';
  try {
    const val = await AsyncStorage.getItem(memoryKey(cid));
    if (val) return val;
    // 兼容旧版
    if (cid === 'group') {
      return (await AsyncStorage.getItem(KEYS.MEMORY)) || '';
    }
    return '';
  } catch {
    return '';
  }
}

export async function saveMemory(memory: string, chatId?: ChatId): Promise<void> {
  const cid = chatId || 'group';
  await AsyncStorage.setItem(memoryKey(cid), memory.slice(-3000));
}

// ========== 设置 ==========

export interface AppSettings {
  yandereAutoNaughty: boolean;
  noDescriptions: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  yandereAutoNaughty: true,
  noDescriptions: false,
};

export async function getSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

// ========== 清空所有数据 ==========

export async function clearAll(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
  try { await SecureStore.deleteItemAsync(KEYS.API_KEY); } catch {}
  try { await SecureStore.deleteItemAsync(KEYS.API_BASE_URL); } catch {}
}
