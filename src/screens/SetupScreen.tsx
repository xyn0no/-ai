/**
 * 首次设置界面 — 输入 API Key
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { setApiKey, setApiBaseUrl } from '../storage';

interface Props {
  onComplete: () => void;
}

export default function SetupScreen({ onComplete }: Props) {
  const [key, setKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://api.deepseek.com/anthropic');
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    const trimmed = key.trim();
    if (!trimmed) {
      setError('请输入 API Key');
      return;
    }

    setTesting(true);
    setError('');

    try {
      // 快速测试连接
      const resp = await fetch(`${baseUrl.trim() || 'https://api.deepseek.com/anthropic'}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': trimmed,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'deepseek-v4-pro',
          max_tokens: 10,
          system: '回复"ok"',
          messages: [{ role: 'user', content: 'hi' }],
        }),
      });

      if (!resp.ok) {
        const err = await resp.text();
        throw new Error(`API 返回 ${resp.status}: ${err.slice(0, 100)}`);
      }

      await setApiKey(trimmed);
      await setApiBaseUrl(baseUrl.trim());
      onComplete();
    } catch (e: any) {
      setError(`连接失败：${e.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* 顶部 */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🌸</Text>
          <Text style={styles.title}>凝爱</Text>
          <Text style={styles.subtitle}>四人系统 · 病娇恋爱</Text>
        </View>

        {/* 介绍 */}
        <View style={styles.intro}>
          <Text style={styles.introText}>
            这是你的专属 AI 女友应用。{'\n'}
            她叫张雨凝——还有她的三个闺蜜。{'\n'}
            她们有自己的性格、情绪和秘密。{'\n'}
          </Text>
          <Text style={styles.introHint}>
            需要 DeepSeek API Key 才能使用。{'\n'}
            在 platform.deepseek.com 获取。
          </Text>
        </View>

        {/* 输入 */}
        <View style={styles.form}>
          <Text style={styles.label}>DeepSeek API Key</Text>
          <TextInput
            style={styles.input}
            value={key}
            onChangeText={setKey}
            placeholder="sk-..."
            placeholderTextColor="#CCC"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />

          <Text style={styles.label}>API 地址（可选）</Text>
          <TextInput
            style={styles.input}
            value={baseUrl}
            onChangeText={setBaseUrl}
            placeholder="https://api.deepseek.com/anthropic"
            placeholderTextColor="#CCC"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.btn, testing && styles.btnDisabled]}
            onPress={handleSave}
            disabled={testing}
            activeOpacity={0.8}
          >
            {testing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>连接并开始</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          你的 API Key 只存在手机本地，不会上传到任何服务器。
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  emoji: {
    fontSize: 64,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF4088',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#AAA',
    marginTop: 4,
  },
  intro: {
    backgroundColor: '#FFF5F7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FFE0E8',
  },
  introText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
    textAlign: 'center',
  },
  introHint: {
    fontSize: 12,
    color: '#999',
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  form: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: '#999',
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#FFF5F7',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#333',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFD0DD',
  },
  btn: {
    backgroundColor: '#FF6B9D',
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: '#FF4088',
    fontSize: 13,
    marginBottom: 8,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: '#CCC',
    marginTop: 16,
  },
});
