/**
 * 本地存储封装 (AsyncStorage)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const KEYS = {
  API_KEY: 'yuning_api_key',
  API_BASE_URL: 'yuning_api_base_url',
  CHAT_HISTORY: 'yuning_chat_history',
  SETTINGS: 'yuning_settings',
  MEMORY: 'yuning_memory',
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

// ========== 聊天历史 ==========

export interface HistoryTurn {
  user: string;
  assistant: string;
  time: string;
}

export async function getChatHistory(): Promise<HistoryTurn[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.CHAT_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveChatHistory(history: HistoryTurn[]): Promise<void> {
  // 只保留最近50轮
  const trimmed = history.slice(-50);
  await AsyncStorage.setItem(KEYS.CHAT_HISTORY, JSON.stringify(trimmed));
}

// ========== 长期记忆 ==========

export async function getMemory(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(KEYS.MEMORY)) || '';
  } catch {
    return '';
  }
}

export async function saveMemory(memory: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.MEMORY, memory.slice(-3000));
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
