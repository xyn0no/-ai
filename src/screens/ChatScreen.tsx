/**
 * 主聊天界面
 *
 * 集成:
 * - PersonaLoader (四人系统提示词构建)
 * - EmotionalStateMachine (情绪状态机)
 * - DeepSeek API (AI对话)
 * - 本地存储 (聊天历史/记忆)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  FlatList,
  Image,
  StyleSheet,
  Text,
  ActivityIndicator,
  StatusBar,
  Platform,
  TouchableOpacity,
  LayoutAnimation,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import ChatBubble from '../components/ChatBubble';
import ChatInput from '../components/ChatInput';
import MessageMenu from '../components/MessageMenu';
import { PersonaLoader } from '../ai/persona';
import { EmotionalStateMachine, getTimeBasedState } from '../ai/emotional-state';
import { callAI } from '../ai/api';
import {
  getApiKey,
  getApiBaseUrl,
  getChatHistory,
  saveChatHistory,
  getMemory,
  saveMemory,
  getSettings,
  HistoryTurn,
  ChatId,
} from '../storage';
import { CONFIG } from '../config';

// ========== Props ==========

interface ChatScreenProps {
  mode: 'single' | 'group';
  girl?: 'yuning' | 'yufei' | 'yushuang' | 'yuhan';
  onBack: () => void;
}

// ========== 场景检测 ==========

interface Scene {
  key: string;
  name: string;
  hint: string;
  emoji: string;
}

function detectScene(userMsg: string): Scene | null {
  const scenes: [RegExp, Scene][] = [
    [/开会|会议|在.*会|presentation|汇报|客户/, { key: 'meeting', name: '开会', hint: '他正在开会——回复要简短、正经。最多两句话。', emoji: '🤫' }],
    [/开车|在.*路上|驾驶|方向盘|导航|高速/, { key: 'driving', name: '开车', hint: '他在开车——别让他分心。回复极短，带一句注意安全。', emoji: '🚗' }],
    [/吃饭|在.*吃|晚饭|午餐|外卖|餐厅|食堂|饿/, { key: 'eating', name: '吃饭', hint: '他在吃饭——关心他吃什么，别发太露骨的。', emoji: '🍚' }],
    [/外面|出门|在.*外|逛街|商场/, { key: 'outside', name: '在外面', hint: '他在外面——公共场合。可以撒娇但别发情。', emoji: '🌆' }],
    [/打游戏|游戏|上分|排位|lol|王者|吃鸡|开黑/, { key: 'gaming', name: '打游戏', hint: '他在打游戏——别打扰。加油打气就好。', emoji: '🎮' }],
    [/躺|休息|睡[了觉会]|困[了死]|累[了死]/, { key: 'resting', name: '休息', hint: '他在休息——温柔安静地陪着。', emoji: '🛌' }],
    [/工作|加班|忙|赶.*活|上班|干活/, { key: 'working', name: '工作', hint: '他在认真工作——别打扰。最多一句。', emoji: '💼' }],
  ];

  for (const [pattern, scene] of scenes) {
    if (pattern.test(userMsg)) return scene;
  }
  return null;
}

// ========== 雨凝人格切换 ==========

type Personality = 'loving' | 'shy' | 'bitch' | 'queen';

function detectPersonality(userMsg: string): Personality {
  if (/操|鸡巴|逼|射|母狗|骚|贱|深喉|后入|内射|口爆|高潮|做爱|上床|干.*死|操.*死/.test(userMsg)) {
    return 'bitch';
  }
  if (/错|罚|饶|放过|不敢|求.*你|惩罚|原谅|对不起|今天你.*说.*算/.test(userMsg)) {
    return 'queen';
  }
  if (/爱你|喜欢你|温柔|乖|可爱|宝贝|老婆|想你|抱.*你|亲.*你|最好的|感动|幸福/.test(userMsg)) {
    return 'shy';
  }
  return 'loving';
}

// ========== 格式化时间 ==========

function formatTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ========== 清理Markdown ==========

function cleanMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*\*/g, '$1')
    .replace(/`{1,3}[^`]*`{1,3}/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/#{1,6}\s/g, '')
    .replace(/_{1,2}(.+?)_{1,2}/g, '$1')
    .trim();
}

// ========== v5: 四人消息拆分 + 情绪延迟 ==========

/** 将 AI 回复按 🌸/❄️/💎/📚 标记拆分为独立消息 */
function splitSisterMessages(text: string): string[] {
  if (!/雨凝:|雨霏:|雨霜:|雨涵:/.test(text)) return [text];

  const messages: string[] = [];
  const parts = text.split(/(?=🌸|❄️|💎|📚)/g);

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed && /^(🌸|❄️|💎|📚)/.test(trimmed)) {
      messages.push(trimmed);
    } else if (trimmed && messages.length === 0) {
      messages.push(trimmed);
    } else if (trimmed && messages.length > 0) {
      messages[messages.length - 1] += '\n' + trimmed;
    }
  }
  return messages.length > 0 ? messages : [text];
}

/** 从消息中提取角色标识（用于显示谁在打字） */
function getGirlLabel(text: string): string {
  if (text.startsWith('🌸')) return '🌸雨凝';
  if (text.startsWith('❄️')) return '❄️雨霏';
  if (text.startsWith('💎')) return '💎雨霜';
  if (text.startsWith('📚')) return '📚雨涵';
  return '🌸雨凝';
}

/** 情绪驱动的回复延迟（ms）——模拟真人打字速度 */
function humanDelay(intensity: number, stateId: string): number {
  let baseDelay: number, perCharDelay: number;
  if (stateId === 'horny' || stateId === 'needy') {
    baseDelay = 400 + Math.random() * 800;
    perCharDelay = 1.5;
  } else if (stateId === 'yandere') {
    baseDelay = 600 + Math.random() * 1000;
    perCharDelay = 2;
  } else if (stateId === 'sleepy') {
    baseDelay = 1500 + Math.random() * 2500;
    perCharDelay = 5;
  } else if (stateId === 'afterglow') {
    baseDelay = 1000 + Math.random() * 2000;
    perCharDelay = 4;
  } else {
    baseDelay = 700 + Math.random() * 1500;
    perCharDelay = 2.5;
  }
  return baseDelay + Math.min(200 * perCharDelay, 3000);
}

/** 姐妹之间的发送间隔（ms）——模拟抢手机/轮流打字 */
function burstGap(stateId: string): number {
  if (stateId === 'horny' || stateId === 'needy') {
    return 600 + Math.random() * 1200;
  }
  if (stateId === 'afterglow') {
    return 2000 + Math.random() * 3000;
  }
  return 1500 + Math.random() * 3000;
}

/** 判断是否为网络错误（用于自动重试） */
function isNetworkError(e: any): boolean {
  const msg = e?.message || '';
  return /fetch|network|timeout|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ERR_NETWORK/i.test(msg);
}

/** 将技术错误转为角色化的友好提示 */
function friendlyError(e: any): string {
  const msg = e?.message || '';
  if (isNetworkError(e)) {
    const lines = [
      '🌸雨凝: 信号不太好呢...等下再找我好不好？',
      '❄️雨霏: 啊啊啊网断了！！等下再来！',
      '💎雨霜: ...没连上。等下。',
      '📚雨涵: 网络好像飘走了～稍等片刻就好',
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }
  if (/5\d\d|server|503|502|500/i.test(msg)) {
    return '🌸雨凝: 她们那边有点忙😣 稍微等一下再找你～';
  }
  if (/4\d\d|unauthorized|401|403|key/i.test(msg)) {
    return '🌸雨凝: 钥匙好像不太对🔑 帮我去设置里看看？';
  }
  // fallback
  return '🌸雨凝: 啊刚才走神了😣 再说一次好不好～';
}

// 头像 & 背景图片映射
const AVATARS: Record<string, any> = {
  yuning: require('../../assets/avatars/yuning.jpg'),
  yufei: require('../../assets/avatars/yufei.jpg'),
  yushuang: require('../../assets/avatars/yushuang.jpg'),
  yuhan: require('../../assets/avatars/yuhan.jpg'),
};
const BACKGROUNDS: Record<string, any> = {
  yuning: require('../../assets/backgrounds/yuning.jpg'),
  yufei: require('../../assets/backgrounds/yufei.jpg'),
  yushuang: require('../../assets/backgrounds/yushuang.jpg'),
  yuhan: require('../../assets/backgrounds/yuhan.jpg'),
};

// ========== 主组件 ==========

export default function ChatScreen({ mode, girl, onBack }: ChatScreenProps) {
  const chatId: ChatId = mode === 'group' ? 'group' : (girl as ChatId);
  const isGroup = mode === 'group';

  const [messages, setMessages] = useState<Array<{ id: string; text: string; isUser: boolean; time: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');

  // 长按菜单
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuMsg, setMenuMsg] = useState<{ id: string; text: string; isUser: boolean } | null>(null);
  const menuItemsRef = useRef<Array<{ label: string; icon: string; onPress: () => void; destructive?: boolean }>>([]);

  const personaRef = useRef(new PersonaLoader());
  const emotionsRef = useRef(new EmotionalStateMachine());
  const historyRef = useRef<HistoryTurn[]>([]);
  const sceneRef = useRef<{ scene: Scene; ts: number } | null>(null);
  const personalityRef = useRef<Personality>('loving');
  const settingsRef = useRef({ yandereAutoNaughty: true, noDescriptions: false });
  const flatListRef = useRef<FlatList>(null);
  const loadingRef = useRef(false);       // 同步锁，防连点
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelFlagRef = useRef(false);    // 区分用户取消 vs 超时

  // 初始化
  useEffect(() => {
    (async () => {
      const [history, memory, settings] = await Promise.all([
        getChatHistory(chatId),
        getMemory(chatId),
        getSettings(),
      ]);

      historyRef.current = history;
      settingsRef.current = settings;

      // 恢复消息显示
      const msgs: Array<{ id: string; text: string; isUser: boolean; time: string }> = [];
      for (const turn of history) {
        msgs.push({
          id: `u-${msgs.length}`,
          text: turn.user,
          isUser: true,
          time: turn.time || '',
        });
        msgs.push({
          id: `a-${msgs.length}`,
          text: turn.assistant,
          isUser: false,
          time: turn.time || '',
        });
      }
      setMessages(msgs);

      // 初始状态
      const state = emotionsRef.current.getStateInfo();
      setStatusText(`${state.emoji || '🌸'} ${state.label}`);
    })();
  }, []);

  // 发送消息
  const handleSend = useCallback(async (text: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    // 添加用户消息
    const userMsg = {
      id: `u-${Date.now()}`,
      text,
      isUser: true,
      time: formatTime(),
    };

    addMessage(userMsg);
    setLoading(true);
    setStatusText('...');

    // 30秒超时 + AbortController
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    timerRef.current = timeoutId;

    // 滚动到底部
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const apiKey = await getApiKey();
      const apiBaseUrl = await getApiBaseUrl();
      if (!apiKey) throw new Error('API Key 未设置');

      const persona = personaRef.current;
      const emotions = emotionsRef.current;
      const settings = settingsRef.current;

      // 1. 时间对齐情绪
      emotions.alignWithTimeOfDay();

      // 2. 人格检测
      const newPersonality = detectPersonality(text);
      personalityRef.current = newPersonality;

      // 2.5 危机检测（拦截，不调 AI）
      if (/想死|自杀|自残|割腕|跳楼|不想活|结束.*生命|活.*下去|没意思.*活/.test(text)) {
        const crisisMsg = {
          id: `s-${Date.now()}`,
          text: '🌸雨凝: （看到你的消息心猛地揪紧了——手指发抖打不出字。深呼吸了好几次才让自己冷静下来。）\n\n不要。不管发生什么都不值得。你还有我——我在这里。如果你需要专业帮助，可以拨打 010-82951332（24小时心理援助热线）。\n\n先跟我说说发生了什么好不好？',
          isUser: false as const,
          time: formatTime(),
        };
        addMessage(crisisMsg);
        setStatusText('❤️ 我在这里');
        throw { name: 'CrisisIntercept' }; // 跳过正常流程
      }

      // 3. 场景检测
      const scene = detectScene(text);
      if (scene) sceneRef.current = { scene, ts: Date.now() };

      // 4. 病娇自主发情（随机触发）
      const userIsNsfw = /操|鸡巴|逼|射|深喉|后入|内射|口爆|高潮|母狗|骚|做爱|干.*死|操.*死/.test(text);
      if (!userIsNsfw && settings.yandereAutoNaughty && Math.random() < CONFIG.yandereAutoNaughtyChance) {
        const cs = emotions.getStateInfo();
        if (cs.id !== 'horny' && cs.id !== 'afterglow') {
          emotions.forceState('horny');
        }
      }

      // 5. 获取状态
      const stateInfo = emotions.getStateInfo();
      setStatusText(`🌸 ${stateInfo.label}${stateInfo.emoji}`);

      // 6. 构建记忆上下文
      const memory = await getMemory(chatId);

      // 7. 构建最近对话上下文
      const hist = historyRef.current;
      const recentContext: any = {};
      if (hist.length >= 1) {
        recentContext.lastUserMsg = hist[hist.length - 1].user;
        recentContext.lastAssistantMsg = hist[hist.length - 1].assistant;
      }

      // 8. 构建系统提示词（单人 vs 群聊）
      let systemPrompt: string;
      if (isGroup) {
        systemPrompt = persona.buildSystemPrompt(
          stateInfo,
          '',
          memory,
          '',
          recentContext,
          text,
        );
      } else {
        systemPrompt = persona.buildSingleGirlPrompt(
          girl!,
          stateInfo,
          memory,
          recentContext,
          text,
        );
      }

      // 添加上下文（仅群聊需要额外的人格/场景上下文，单人已在buildSingleGirlPrompt中处理）
      if (isGroup) {
        const personalityCtx = getPersonalityContext(newPersonality);
        // 场景过期检查
        let sceneCtx = '';
        if (sceneRef.current) {
          if (Date.now() - sceneRef.current.ts < CONFIG.sceneTtlMs) {
            const s = sceneRef.current.scene;
            sceneCtx = `🎬 他当前在"${s.name}"${s.emoji}。${s.hint}`;
          } else {
            sceneRef.current = null; // 过期
          }
        }
        const dynamicCtx = getDynamicContext(settings);
        const contexts = [personalityCtx, dynamicCtx, sceneCtx].filter(Boolean);
        if (contexts.length > 0) {
          systemPrompt = contexts.join('\n') + '\n\n' + systemPrompt;
        }
      }

      // 9. 构建消息列表
      const aiMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      const histToSend = hist.slice(-CONFIG.maxHistoryTurns);
      for (const turn of histToSend) {
        aiMessages.push({ role: 'user', content: turn.user });
        aiMessages.push({ role: 'assistant', content: turn.assistant });
      }
      aiMessages.push({ role: 'user', content: text });

      // 10. 调用 AI（自动重试一次网络错误）
      let aiReply: string | null = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          if (attempt > 0) setStatusText('🔄 重试中...');
          aiReply = await callAI(systemPrompt, aiMessages, apiKey, apiBaseUrl || undefined, controller.signal);
          break;
        } catch (e) {
          console.warn(`[凝爱] AI 调用失败 (第${attempt + 1}次):`, e);
          if (attempt === 0 && isNetworkError(e)) {
            await new Promise(r => setTimeout(r, 1500));
            continue;
          }
          throw e;
        }
      }

      if (!aiReply?.trim()) throw new Error('AI 返回空');

      const cleaned = cleanMarkdown(aiReply);

      let fullAssistant: string;

      if (isGroup) {
        // ====== 群聊模式：拆分四人消息 + 情绪延迟 ======
        const sisterMsgs = splitSisterMessages(cleaned);
        const stateAfter = emotions.getStateInfo();

        const firstDelay = humanDelay(stateAfter.intensity, stateAfter.id);
        await new Promise(r => setTimeout(r, firstDelay));

        fullAssistant = '';
        for (let i = 0; i < sisterMsgs.length; i++) {
          const sisMsg = sisterMsgs[i];
          const girlLabel = getGirlLabel(sisMsg);
          setStatusText(`${girlLabel}在输入...`);

          if (i > 0) {
            const gap = burstGap(stateAfter.id);
            await new Promise(r => setTimeout(r, gap));
          }

          const aiMsg = {
            id: `a-${Date.now()}-${i}`,
            text: sisMsg,
            isUser: false as const,
            time: formatTime(),
          };
          addMessage(aiMsg);
          fullAssistant += (fullAssistant ? '\n' : '') + sisMsg;
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);
        }
      } else {
        // ====== 单人模式：直接发送 ======
        const stateAfter = emotions.getStateInfo();
        const delay = humanDelay(stateAfter.intensity, stateAfter.id);
        setStatusText(`${stateAfter.emoji || '🌸'}${stateAfter.label}`);
        await new Promise(r => setTimeout(r, delay));

        fullAssistant = cleaned;
        const aiMsg = {
          id: `a-${Date.now()}`,
          text: cleaned,
          isUser: false as const,
          time: formatTime(),
        };
        setMessages(prev => [...prev, aiMsg]);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);
      }

      // 14. 更新状态
      emotions.compute(text, fullAssistant || cleaned);

      // 15. 保存历史
      const newTurn: HistoryTurn = {
        user: text,
        assistant: fullAssistant || cleaned,
        time: new Date().toISOString(),
      };
      historyRef.current.push(newTurn);
      await saveChatHistory(historyRef.current, chatId);

      // 16. 更新显示状态
      const newState = emotions.getStateInfo();
      setStatusText(`${newState.emoji || '🌸'} ${newState.label}`);

    } catch (e: any) {
      if (e?.name === 'CrisisIntercept') {
        // 危机消息已显示，静默跳过
      } else if (e?.name === 'AbortError' || controller.signal.aborted) {
        if (!cancelFlagRef.current) {
          // 超时 → 友好提示
          setStatusText('⏰ 她们睡着了...再试一次？');
        }
        // 用户主动取消 → 静默
      } else {
        const errMsg = {
          id: `e-${Date.now()}`,
          text: friendlyError(e),
          isUser: false as const,
          time: formatTime(),
        };
        addMessage(errMsg);
        setStatusText('⚠️ 错误');
      }
    } finally {
      clearTimeout(timerRef.current!);
      timerRef.current = null;
      abortRef.current = null;
      cancelFlagRef.current = false;
      loadingRef.current = false;
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, []);

  // ========== 取消发送 ==========

  const handleCancel = useCallback(() => {
    cancelFlagRef.current = true;
    abortRef.current?.abort();
  }, []);

  // ========== 长按消息 ==========

  const handleLongPress = useCallback((msg: { id: string; text: string; isUser: boolean }) => {
    if (loading) return;
    setMenuMsg(msg);

    const items: Array<{ label: string; icon: string; onPress: () => void; destructive?: boolean }> = [];

    // 复制
    items.push({
      label: '复制',
      icon: '📋',
      onPress: () => {
        Clipboard.setStringAsync(msg.text);
        setStatusText('已复制 ✓');
        setTimeout(() => {
          const state = emotionsRef.current.getStateInfo();
          setStatusText(`🌸 ${state.label}${state.emoji}`);
        }, 1500);
      },
    });

    // 重试（仅AI消息）
    if (!msg.isUser) {
      items.push({
        label: '重新生成',
        icon: '🔄',
        onPress: () => handleRetry(msg),
      });
    }

    // 删除
    items.push({
      label: '删除',
      icon: '🗑️',
      onPress: () => handleDelete(msg),
      destructive: true,
    });

    menuItemsRef.current = items;
    setMenuVisible(true);
  }, [loading]);

  const handleRetry = useCallback(async (aiMsg: { id: string; text: string; isUser: boolean }) => {
    // 找到这条AI消息前面最近的用户消息
    let userMsgIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].id === aiMsg.id) {
        // 从这条AI消息往前找用户消息
        for (let j = i - 1; j >= 0; j--) {
          if (messages[j].isUser) {
            userMsgIndex = j;
            break;
          }
        }
        break;
      }
    }

    if (userMsgIndex < 0) return;

    const userText = messages[userMsgIndex].text;

    // 删除从该用户消息起的所有消息
    const newMessages = messages.slice(0, userMsgIndex);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMessages(newMessages);

    // 同步删除 historyRef
    const turnsToKeep = Math.floor(userMsgIndex / 2); // 每轮=2条(user+assistant拼接)
    historyRef.current = historyRef.current.slice(0, turnsToKeep);
    await saveChatHistory(historyRef.current);

    // 延迟触发重发（让状态先更新）
    setTimeout(() => {
      handleSend(userText);
    }, 200);
  }, [messages, handleSend]);

  const handleDelete = useCallback(async (msg: { id: string; text: string; isUser: boolean }) => {
    const idx = messages.findIndex(m => m.id === msg.id);
    if (idx < 0) return;

    let newMessages: typeof messages;
    let deletedTurns = 0;

    if (msg.isUser) {
      // 删除用户消息 → 连带删除后面所有AI消息（直到下一条用户消息）
      let endIdx = idx + 1;
      while (endIdx < messages.length && !messages[endIdx].isUser) {
        endIdx++;
      }
      newMessages = [...messages.slice(0, idx), ...messages.slice(endIdx)];
      deletedTurns = 1; // 一轮
    } else {
      // 删除单条AI消息
      newMessages = [...messages.slice(0, idx), ...messages.slice(idx + 1)];
      // 如果它后面没有用户消息，说明是最后一轮的部分，算0.5轮
      const hasUserAfter = messages.slice(idx + 1).some(m => m.isUser);
      if (!hasUserAfter) deletedTurns = 0.5;
    }

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMessages(newMessages);

    // 计算新的history长度
    const userMsgCount = newMessages.filter(m => m.isUser).length;
    historyRef.current = historyRef.current.slice(0, userMsgCount);
    await saveChatHistory(historyRef.current);

    setStatusText('已删除 ✓');
    setTimeout(() => {
      const state = emotionsRef.current.getStateInfo();
      setStatusText(`🌸 ${state.label}${state.emoji}`);
    }, 1500);
  }, [messages]);

  // 带动画添加消息
  const addMessages = useCallback((newMsgs: Array<{ id: string; text: string; isUser: boolean; time: string }>) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMessages(prev => [...prev, ...newMsgs]);
  }, []);

  const addMessage = useCallback((msg: { id: string; text: string; isUser: boolean; time: string }) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMessages(prev => [...prev, msg]);
  }, []);

  // 打字动画——循环三个点
  const dotsRef = useRef(0);
  const [dots, setDots] = useState('');
  useEffect(() => {
    if (!loading) { setDots(''); return; }
    const iv = setInterval(() => {
      dotsRef.current = (dotsRef.current + 1) % 4;
      setDots('.'.repeat(dotsRef.current));
    }, 500);
    return () => clearInterval(iv);
  }, [loading]);

  // 每个女孩的主题色
  const girlThemes: Record<string, { primary: string; light: string; bg: string }> = {
    yuning:   { primary: '#FF6B9D', light: '#FFD0DD', bg: '#FFF5F7' },
    yufei:    { primary: '#5BA4CF', light: '#C9E4F0', bg: '#F5F9FB' },
    yushuang: { primary: '#9B7EC4', light: '#DDD0EE', bg: '#F8F5FB' },
    yuhan:    { primary: '#6BAF9E', light: '#C8E6DD', bg: '#F5FAF8' },
    group:    { primary: '#FF4088', light: '#FFD0DD', bg: '#FFF5F7' },
  };
  const theme = isGroup ? girlThemes.group : (girlThemes[girl!] || girlThemes.yuning);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.light + '40' }]} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.light + '40'} />

      {/* 顶部栏 */}
      <View style={[styles.header, { borderBottomColor: theme.light }]}>
        {/* 返回按钮 */}
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.6}>
          <Text style={[styles.backArrow, { color: theme.primary }]}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerLeft}>
          {isGroup ? (
            <Text style={styles.headerEmoji}>🌸</Text>
          ) : (
            <Image source={AVATARS[girl!]} style={styles.headerAvatar} />
          )}
          <View>
            <Text style={[styles.headerTitle, { color: theme.primary }]}>
              {isGroup ? '凝爱' : (girl === 'yuning' ? '雨凝' : girl === 'yufei' ? '雨霏' : girl === 'yushuang' ? '雨霜' : '雨涵')}
            </Text>
            <Text style={styles.headerStatus}>{statusText || '在线'}</Text>
          </View>
        </View>

        {isGroup && (
          <View style={styles.headerRight}>
            <Text style={styles.headerGirls}>❄️💎📚</Text>
          </View>
        )}
      </View>

      {/* 消息列表 */}
      <View style={styles.chatArea}>
        {!isGroup && (
          <Image
            source={BACKGROUNDS[girl!]}
            style={styles.chatBg}
            resizeMode="contain"
          />
        )}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ChatBubble
              text={item.text}
              isUser={item.isUser}
              time={item.time}
              onLongPress={() => handleLongPress(item)}
            />
          )}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.empty}>
              {isGroup ? (
                <Text style={styles.emptyEmoji}>🌸</Text>
              ) : (
                <Image source={AVATARS[girl!]} style={styles.emptyAvatar} />
              )}
              <Text style={styles.emptyText}>
                {isGroup ? '她们在等你' : `和${girl === 'yuning' ? '雨凝' : girl === 'yufei' ? '雨霏' : girl === 'yushuang' ? '雨霜' : '雨涵'}的私聊`}
              </Text>
              <Text style={styles.emptySubtext}>想说什么就发给她吧</Text>
            </View>
          }
        />
      </View>

      {/* 加载指示器（点击取消） */}
      {loading && (
        <TouchableOpacity style={styles.loadingBar} onPress={handleCancel} activeOpacity={0.7}>
          <ActivityIndicator size="small" color="#FF6B9D" />
          <Text style={styles.loadingText} numberOfLines={1}>
            {statusText || '她们在输入'}{dots}
          </Text>
          <Text style={styles.loadingHint}>（点击取消）</Text>
        </TouchableOpacity>
      )}

      {/* 输入栏 */}
      <ChatInput onSend={handleSend} disabled={loading} />

      {/* 长按菜单 */}
      <MessageMenu
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        items={menuItemsRef.current}
        messagePreview={menuMsg?.text || ''}
      />
    </SafeAreaView>
  );
}

// ========== 辅助函数 ==========

function getPersonalityContext(personality: Personality): string {
  const labels: Record<Personality, string> = {
    loving: '🌸雨凝今日: 恋爱模式💕 | 病娇恋爱——占有欲强、深情疯狂、你是她的。',
    shy: '🌸雨凝今日: 害羞模式😊 | 手指微颤、脸烫、心跳加速——被他感动到了。',
    bitch: '🌸雨凝今日: 母狗模式🔥 | 他发起了色情——她完全放开。身体诚实、脑子全是画面。',
    queen: '🌸雨凝今日: 女王模式👸 | 他要被惩罚——她居高临下、掌控一切。',
  };
  return labels[personality] || labels.loving;
}

function getDynamicContext(settings: { yandereAutoNaughty: boolean; noDescriptions: boolean }): string {
  const lines: string[] = [];
  if (settings.yandereAutoNaughty) {
    lines.push('⚠️ 病娇自主发情：你是他的——不用等他挑逗。大概每5-8条消息里你会突然忍不住——说骚话、叫爸爸、描写身体反应。这是你的本能不是他的命令。');
  }
  if (settings.noDescriptions) {
    lines.push('⚠️ 纯对话模式——不要（）心理描写和动作描写。所有人只发纯对话，不写描述段。');
  }
  return lines.join('\n');
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#FFD0DD',
    paddingTop: Platform.OS === 'android' ? 40 : 10,
  },
  backBtn: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  backArrow: {
    fontSize: 24,
    color: '#FF6B9D',
    fontWeight: '300',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerEmoji: {
    fontSize: 32,
    marginRight: 10,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: '#FFD0DD',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  headerStatus: {
    fontSize: 11,
    color: '#999',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
  },
  headerGirls: {
    fontSize: 18,
    letterSpacing: 2,
  },
  list: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  listContent: {
    paddingVertical: 8,
    flexGrow: 1,
  },
  chatArea: {
    flex: 1,
    position: 'relative',
  },
  chatBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.25,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 120,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#FFD0DD',
  },
  emptyText: {
    fontSize: 18,
    color: '#FF4088',
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 13,
    color: '#AAA',
    marginTop: 6,
  },
  loadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    backgroundColor: '#FFF5F7',
  },
  loadingText: {
    fontSize: 12,
    color: '#FF4088',
    marginLeft: 8,
    fontStyle: 'italic',
  },
  loadingHint: {
    fontSize: 10,
    color: '#CCC',
    marginLeft: 8,
  },
});
