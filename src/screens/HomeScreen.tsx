/**
 * 首页 — 微信风格聊天列表
 *
 * 显示五个聊天入口：雨凝 / 雨霏 / 雨霜 / 雨涵 / 四人聊天群
 * 每个入口显示最后一条消息的预览
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  StatusBar,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CHAT_META, ChatId, getChatPreviews, HistoryTurn } from '../storage';
import { getGirlColor } from '../config';

interface Props {
  onEnterChat: (mode: 'single' | 'group', girl?: 'yuning' | 'yufei' | 'yushuang' | 'yuhan') => void;
}

interface ChatPreview {
  chatId: ChatId;
  lastMsg: string;
  lastTime: string;
}

/** 格式化预览时间 */
function formatPreviewTime(isoStr: string): string {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    return `${d.getMonth() + 1}/${d.getDate()}`;
  } catch {
    return '';
  }
}

/** 截断预览文本 */
function truncatePreview(text: string, maxLen: number = 30): string {
  if (!text) return '';
  // 去掉 emoji 前缀和名字前缀
  const cleaned = text.replace(/^(🌸|❄️|💎|📚)(雨凝|雨霏|雨霜|雨涵)?[:：]\s*/, '').trim();
  // 去掉括号描述
  const noDesc = cleaned.replace(/[（(][^)）]*[)）]/g, '').trim();
  if (noDesc.length > maxLen) return noDesc.slice(0, maxLen) + '...';
  return noDesc;
}

export default function HomeScreen({ onEnterChat }: Props) {
  const [previews, setPreviews] = useState<ChatPreview[]>([]);

  const loadPreviews = useCallback(async () => {
    const p = await getChatPreviews();
    setPreviews(p);
  }, []);

  useEffect(() => {
    loadPreviews();
    // 每次回到首页时刷新
    const interval = setInterval(loadPreviews, 2000);
    return () => clearInterval(interval);
  }, [loadPreviews]);

  const chatList: ChatId[] = ['yuning', 'yufei', 'yushuang', 'yuhan', 'group'];

  const renderItem = ({ item: chatId }: { item: ChatId }) => {
    const meta = CHAT_META[chatId];
    const preview = previews.find(p => p.chatId === chatId);
    const color = chatId === 'group' ? '#FF4088' : getGirlColor(
      chatId === 'yuning' ? '🌸' : chatId === 'yufei' ? '❄️' : chatId === 'yushuang' ? '💎' : '📚'
    ).primary;

    return (
      <TouchableOpacity
        style={styles.chatItem}
        activeOpacity={0.6}
        onPress={() => {
          if (chatId === 'group') {
            onEnterChat('group');
          } else {
            onEnterChat('single', chatId as 'yuning' | 'yufei' | 'yushuang' | 'yuhan');
          }
        }}
      >
        {/* 头像 */}
        <View style={[styles.avatar, { backgroundColor: color + '18' }]}>
          <Text style={styles.avatarEmoji}>{meta.emoji}</Text>
        </View>

        {/* 中间信息 */}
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
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* 顶部 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>凝爱</Text>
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
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? 40 : 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#FFD0DD',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF4088',
  },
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
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  chatInfo: {
    flex: 1,
  },
  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  chatTime: {
    fontSize: 12,
    color: '#BBB',
  },
  chatPreview: {
    fontSize: 13,
    color: '#999',
  },
  separator: {
    height: 1,
    backgroundColor: '#FFF0F3',
    marginLeft: 82,
  },
});
