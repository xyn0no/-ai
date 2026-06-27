/**
 * 聊天气泡组件 — 支持四人角色区分
 */

import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { getGirlColor, GIRL_COLORS } from '../config';

interface Props {
  text: string;
  isUser: boolean;
  time: string;
  onLongPress?: () => void;
}

/** 解析消息——检测是否包含四人前缀 */
function parseMessage(text: string): { girl?: string; content: string } {
  // 检查是否以四人emoji开头
  const match = text.match(/^(🌸|❄️|💎|📚)(雨凝|雨霏|雨霜|雨涵)?:/);
  if (match) {
    const emoji = match[1];
    const name = match[2] || GIRL_COLORS[emoji]?.label || '';
    const prefix = match[0];
    const content = text.slice(prefix.length).trim();
    return { girl: emoji, content };
  }
  // 检查其他格式：🌸雨凝:
  const match2 = text.match(/^(🌸雨凝|❄️雨霏|💎雨霜|📚雨涵):/);
  if (match2) {
    const full = match2[1];
    const emoji = full.charAt(0);
    const content = text.slice(match2[0].length).trim();
    return { girl: emoji, content };
  }
  return { content: text };
}

/** 渲染消息内容——支持描述段和对话段 */
function renderContent(text: string, isUser: boolean, girlEmoji?: string) {
  const color = girlEmoji ? getGirlColor(girlEmoji) : null;

  // 检查是否是AI的两段式消息（描述段 + 对话段）
  const lines = text.split('\n');
  const descriptionParts: string[] = [];
  const dialogueParts: string[] = [];
  let inDialogue = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      inDialogue = true;
      continue;
    }
    if (trimmed.startsWith('（') || trimmed.startsWith('(')) {
      descriptionParts.push(trimmed);
    } else if (inDialogue || !trimmed.startsWith('（')) {
      dialogueParts.push(trimmed);
      inDialogue = true;
    }
  }

  if (isUser) {
    return (
      <Text style={styles.userText}>{text}</Text>
    );
  }

  return (
    <View>
      {descriptionParts.length > 0 && (
        <Text style={[styles.description, color ? { color: color.primary + '99' } : {}]}>
          {descriptionParts.join('\n')}
        </Text>
      )}
      {dialogueParts.length > 0 && (
        <Text style={[styles.dialogue, color ? { color: color.primary } : {}]}>
          {dialogueParts.join('\n')}
        </Text>
      )}
      {descriptionParts.length === 0 && dialogueParts.length === 0 && (
        <Text style={[styles.dialogue, color ? { color: color.primary } : {}]}>
          {text}
        </Text>
      )}
    </View>
  );
}

export default function ChatBubble({ text, isUser, time, onLongPress }: Props) {
  const { girl, content } = parseMessage(text);
  const color = girl ? getGirlColor(girl) : null;

  return (
    <Pressable
      style={[styles.container, isUser ? styles.userContainer : styles.aiContainer]}
      onLongPress={onLongPress}
      delayLongPress={400}
    >
      {/* 角色标签（仅AI消息） */}
      {!isUser && girl && (
        <Text style={[styles.girlTag, color ? { color: color.primary } : {}]}>
          {girl} {color?.label || ''}
        </Text>
      )}

      {/* 气泡 */}
      <View style={[
        styles.bubble,
        isUser ? styles.userBubble : styles.aiBubble,
        !isUser && color ? { borderLeftColor: color.primary, borderLeftWidth: 2 } : {},
      ]}>
        {renderContent(content, isUser, girl)}
      </View>

      {/* 时间 */}
      <Text style={[styles.time, isUser ? styles.userTime : styles.aiTime]}>
        {time}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
    marginHorizontal: 12,
    maxWidth: '85%',
  },
  userContainer: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  aiContainer: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  girlTag: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
    marginLeft: 4,
    opacity: 0.7,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  userBubble: {
    backgroundColor: '#FF6B9D',
    borderTopRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#FFE0E8',
  },
  description: {
    fontSize: 13,
    color: '#AAA',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  dialogue: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
    marginTop: 2,
  },
  userText: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  time: {
    fontSize: 10,
    marginTop: 2,
    opacity: 0.35,
  },
  userTime: {
    color: '#AAA',
    marginRight: 4,
  },
  aiTime: {
    color: '#CCC',
    marginLeft: 4,
  },
});
