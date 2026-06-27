/**
 * 张雨凝 AI — 入口
 *
 * 三屏导航:
 * - 无 API Key → SetupScreen
 * - 有 API Key → HomeScreen（聊天列表）
 * - 点击聊天 → ChatScreen（单人/群聊）
 */

import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import ChatScreen from '../src/screens/ChatScreen';
import SetupScreen from '../src/screens/SetupScreen';
import HomeScreen from '../src/screens/HomeScreen';
import { getApiKey } from '../src/storage';

type Screen =
  | { name: 'loading' }
  | { name: 'setup' }
  | { name: 'home' }
  | { name: 'chat'; mode: 'single' | 'group'; girl?: 'yuning' | 'yufei' | 'yushuang' | 'yuhan' };

export default function AppEntry() {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });

  useEffect(() => {
    (async () => {
      const key = await getApiKey();
      setScreen(key ? { name: 'home' } : { name: 'setup' });
    })();
  }, []);

  const handleSetupComplete = () => {
    setScreen({ name: 'home' });
  };

  const handleEnterChat = (mode: 'single' | 'group', girl?: 'yuning' | 'yufei' | 'yushuang' | 'yuhan') => {
    setScreen({ name: 'chat', mode, girl });
  };

  const handleBack = () => {
    setScreen({ name: 'home' });
  };

  // ====== Loading ======
  if (screen.name === 'loading') {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingEmoji}>🌸</Text>
        <ActivityIndicator size="large" color="#FF6B9D" style={{ marginTop: 16 }} />
        <Text style={styles.loadingText}>凝爱</Text>
      </View>
    );
  }

  // ====== Setup ======
  if (screen.name === 'setup') {
    return <SetupScreen onComplete={handleSetupComplete} />;
  }

  // ====== Chat ======
  if (screen.name === 'chat') {
    return (
      <ChatScreen
        mode={screen.mode}
        girl={screen.girl}
        onBack={handleBack}
      />
    );
  }

  // ====== Home ======
  return <HomeScreen onEnterChat={handleEnterChat} onResetKey={() => setScreen({ name: 'setup' })} />;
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
