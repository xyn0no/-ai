/**
 * 首页 — 微信风格聊天列表 v2
 *
 * 改进:
 * - 齿轮设置按钮 + 心情副标题
 * - 在线状态小圆点（按时段判断）
 * - "昨天"时间显示
 * - 群聊视觉分隔
 * - 下拉刷新
 * - 长按清空聊天记录
 * - 底部 footer
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  Text,
  Image,
  StyleSheet,
  StatusBar,
  Platform,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CHAT_META, ChatId, getChatPreviews, clearChatHistory, getSettings, saveSettings, AppSettings } from '../storage';
import { getGirlColor } from '../config';

// 头像图片映射
const AVATARS: Record<string, any> = {
  yuning: require('../../assets/avatars/yuning.jpg'),
  yufei: require('../../assets/avatars/yufei.jpg'),
  yushuang: require('../../assets/avatars/yushuang.jpg'),
  yuhan: require('../../assets/avatars/yuhan.jpg'),
};

interface Props {
  onEnterChat: (mode: 'single' | 'group', girl?: 'yuning' | 'yufei' | 'yushuang' | 'yuhan') => void;
  onResetKey: () => void;
}

interface ChatPreview {
  chatId: ChatId;
  lastMsg: string;
  lastTime: string;
}

// ========== 辅助函数 ==========

/** 按时间判断女孩是否"在线" */
function isGirlAwake(chatId: ChatId): boolean {
  const h = new Date().getHours();
  if (chatId === 'yuning') return h >= 6 && h <= 2;   // 早起晚睡
  if (chatId === 'yufei') return h >= 8 && h <= 23;   // 规律作息
  if (chatId === 'yushuang') return h >= 10 || h <= 3; // 熬夜型
  if (chatId === 'yuhan') return h >= 7 && h <= 22;   // 早睡早起
  return true; // group always active
}

/** 心情副标题 */
function getMoodText(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了，她们都睡了 🌙';
  if (h < 9) return '早安～新的一天开始了 ☀️';
  if (h < 12) return '上午好，她们在想你 💕';
  if (h < 14) return '午安，别忘了吃饭哦 🍚';
  if (h < 18) return '下午好，快下班了吗？🌆';
  if (h < 22) return '晚上好，有人在等你回家 🏠';
  return '深夜了，还不睡吗？🌙';
}

function formatPreviewTime(isoStr: string): string {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 86400000);
    const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    if (msgDay.getTime() === today.getTime()) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    if (msgDay.getTime() === yesterday.getTime()) {
      return '昨天';
    }
    return `${d.getMonth() + 1}/${d.getDate()}`;
  } catch {
    return '';
  }
}

function truncatePreview(text: string, maxLen: number = 28): string {
  if (!text) return '';
  const cleaned = text.replace(/^(🌸|❄️|💎|📚)(雨凝|雨霏|雨霜|雨涵)?[:：]\s*/, '').trim();
  const noDesc = cleaned.replace(/[（(][^)）]*[)）]/g, '').trim();
  if (noDesc.length > maxLen) return noDesc.slice(0, maxLen) + '...';
  return noDesc;
}

// ========== 主组件 ==========

export default function HomeScreen({ onEnterChat, onResetKey }: Props) {
  const [previews, setPreviews] = useState<ChatPreview[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({ yandereAutoNaughty: true, noDescriptions: false });

  const loadPreviews = useCallback(async () => {
    const p = await getChatPreviews();
    setPreviews(p);
  }, []);

  useEffect(() => {
    loadPreviews();
    getSettings().then(setSettings);
  }, [loadPreviews]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPreviews();
    setRefreshing(false);
  }, [loadPreviews]);

  // 长按清空聊天
  const handleLongPress = (chatId: ChatId) => {
    const meta = CHAT_META[chatId];
    Alert.alert(
      '清空聊天记录',
      `确定要清空和${meta.name}的所有聊天记录吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空', style: 'destructive',
          onPress: async () => {
            await clearChatHistory(chatId);
            await loadPreviews();
          },
        },
      ],
    );
  };

  const chatList: ChatId[] = ['yuning', 'yufei', 'yushuang', 'yuhan', 'group'];

  const renderItem = ({ item: chatId }: { item: ChatId }) => {
    const meta = CHAT_META[chatId];
    const preview = previews.find(p => p.chatId === chatId);
    const color = chatId === 'group' ? '#FF4088' : getGirlColor(
      chatId === 'yuning' ? '🌸' : chatId === 'yufei' ? '❄️' : chatId === 'yushuang' ? '💎' : '📚'
    ).primary;
    const online = isGirlAwake(chatId);

    // 群聊上方插入分隔
    if (chatId === 'group') {
      return (
        <TouchableOpacity
          style={styles.chatItem}
          activeOpacity={0.6}
          onPress={() => onEnterChat('group')}
          onLongPress={() => handleLongPress(chatId)}
        >
          <View style={styles.groupSectionHeader}>
            <Text style={styles.groupSectionText}>群聊</Text>
          </View>
          <View style={styles.chatRow}>
            <View style={[styles.avatar, styles.groupAvatar, { backgroundColor: color + '18', borderColor: color + '40' }]}>
              <Text style={styles.avatarEmoji}>{meta.emoji}</Text>
            </View>
            <View style={styles.chatInfo}>
              <View style={styles.chatTop}>
                <Text style={styles.chatName}>{meta.name}</Text>
                {preview?.lastTime ? (
                  <Text style={styles.chatTime}>{formatPreviewTime(preview.lastTime)}</Text>
                ) : null}
              </View>
              <Text style={styles.chatPreview} numberOfLines={1}>
                {preview?.lastMsg ? truncatePreview(preview.lastMsg) : meta.subtitle}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={styles.chatItem}
        activeOpacity={0.6}
        onPress={() => onEnterChat('single', chatId as 'yuning' | 'yufei' | 'yushuang' | 'yuhan')}
        onLongPress={() => handleLongPress(chatId)}
      >
        <View style={styles.chatRow}>
          {/* 头像 + 在线状态点 */}
          <View style={styles.avatarWrapper}>
            <Image
              source={AVATARS[chatId]}
              style={[styles.avatar, { borderColor: color + '50' }]}
            />
            <View style={[styles.onlineDot, online ? styles.onlineActive : styles.onlineOffline]} />
          </View>

          <View style={styles.chatInfo}>
            <View style={styles.chatTop}>
              <View style={styles.nameRow}>
                <Text style={styles.chatName}>{meta.name}</Text>
                {!online && <Text style={styles.sleepTag}>💤</Text>}
              </View>
              {preview?.lastTime ? (
                <Text style={styles.chatTime}>{formatPreviewTime(preview.lastTime)}</Text>
              ) : null}
            </View>
            <Text style={styles.chatPreview} numberOfLines={1}>
              {preview?.lastMsg ? truncatePreview(preview.lastMsg) : meta.subtitle}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* 顶部 */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.headerTitle}>凝爱</Text>
          <TouchableOpacity style={styles.settingsBtn} onPress={() => setSettingsVisible(true)} activeOpacity={0.6}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerMood}>{getMoodText()}</Text>
      </View>

      {/* 聊天列表 */}
      <FlatList
        data={chatList}
        keyExtractor={(item) => item}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.listHeaderText}>消息</Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Text style={styles.footerText}>凝爱 v6 · 本地数据不上传</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF6B9D']}
            tintColor="#FF6B9D"
          />
        }
      />

      {/* 设置弹窗 */}
      <Modal visible={settingsVisible} transparent animationType="fade" onRequestClose={() => setSettingsVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSettingsVisible(false)}>
          <TouchableOpacity style={styles.modalSheet} activeOpacity={1}>
            <Text style={styles.modalTitle}>⚙️ 设置</Text>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>病娇自主发情</Text>
                <Text style={styles.settingDesc}>她们偶尔会自己突然不正经</Text>
              </View>
              <Switch
                value={settings.yandereAutoNaughty}
                onValueChange={(v) => {
                  const next = { ...settings, yandereAutoNaughty: v };
                  setSettings(next);
                  saveSettings(next);
                }}
                trackColor={{ false: '#FFE0E8', true: '#FF6B9D' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>纯对话模式</Text>
                <Text style={styles.settingDesc}>不显示（）心理描写和动作</Text>
              </View>
              <Switch
                value={settings.noDescriptions}
                onValueChange={(v) => {
                  const next = { ...settings, noDescriptions: v };
                  setSettings(next);
                  saveSettings(next);
                }}
                trackColor={{ false: '#FFE0E8', true: '#FF6B9D' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <TouchableOpacity
              style={styles.resetKeyBtn}
              onPress={() => { setSettingsVisible(false); onResetKey(); }}
              activeOpacity={0.6}
            >
              <Text style={styles.resetKeyText}>🔑 更换 API Key</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setSettingsVisible(false)} activeOpacity={0.6}>
              <Text style={styles.modalCloseText}>关闭</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // ====== 顶部 ======
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? 40 : 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#FFD0DD',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF4088',
  },
  settingsBtn: {
    padding: 4,
  },
  settingsIcon: {
    fontSize: 22,
  },
  headerMood: {
    fontSize: 12,
    color: '#BBB',
    marginTop: 2,
  },
  // ====== 列表 ======
  list: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    flexGrow: 1,
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#FFF5F7',
  },
  listHeaderText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
  },
  // ====== 聊天项 ======
  chatItem: {},
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatarWrapper: {
    marginRight: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  groupAvatar: {
    borderStyle: 'dashed' as const,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  // 在线状态点
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  onlineActive: {
    backgroundColor: '#4CD964',
  },
  onlineOffline: {
    backgroundColor: '#CCC',
  },
  // ====== 信息 ======
  chatInfo: {
    flex: 1,
  },
  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  sleepTag: {
    fontSize: 12,
    marginLeft: 4,
  },
  chatTime: {
    fontSize: 12,
    color: '#BBB',
  },
  chatPreview: {
    fontSize: 13,
    color: '#999',
  },
  // ====== 分隔 ======
  separator: {
    height: 1,
    backgroundColor: '#FFF0F3',
    marginLeft: 82,
  },
  // ====== 群聊分隔标题 ======
  groupSectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
    backgroundColor: '#FAFAFA',
  },
  groupSectionText: {
    fontSize: 12,
    color: '#BBB',
    fontWeight: '600',
  },
  // ====== 底部 ======
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: '#DDD',
  },
  // ====== 设置弹窗 ======
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF4088',
    marginBottom: 16,
    textAlign: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#FFF0F3',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  settingDesc: {
    fontSize: 12,
    color: '#BBB',
    marginTop: 2,
  },
  resetKeyBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFF5F7',
    alignItems: 'center',
  },
  resetKeyText: {
    fontSize: 14,
    color: '#999',
  },
  modalCloseBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFF5F7',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: '#FF6B9D',
    fontWeight: '600',
  },
});
