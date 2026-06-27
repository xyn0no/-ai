/**
 * 张雨凝 AI — 入口
 *
 * 判断是否已配置 API Key:
 * - 有 → 直接进入聊天
 * - 无 → 进入设置界面
 */

import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import ChatScreen from '../src/screens/ChatScreen';
import SetupScreen from '../src/screens/SetupScreen';
import { getApiKey } from '../src/storage';

export default function AppEntry() {
  const [ready, setReady] = useState(false);
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    (async () => {
      const key = await getApiKey();
      setHasKey(!!key);
      setReady(true);
    })();
  }, []);

  const handleSetupComplete = () => {
    setHasKey(true);
  };

  if (!ready) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingEmoji}>🌸</Text>
        <ActivityIndicator size="large" color="#FF6B9D" style={{ marginTop: 16 }} />
        <Text style={styles.loadingText}>凝爱</Text>
      </View>
    );
  }

  if (!hasKey) {
    return <SetupScreen onComplete={handleSetupComplete} />;
  }

  return <ChatScreen />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 64,
  },
  loadingText: {
    fontSize: 18,
    color: '#FF6B9D',
    marginTop: 8,
    fontWeight: '600',
  },
});
