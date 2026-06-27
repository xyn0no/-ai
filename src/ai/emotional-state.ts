/**
 * 🌸 张雨凝 — 情感状态机 v4.1
 *
 * 病娇恋爱默认：时间分布含horny，AI会自发不正经
 * 8状态: warm | playful | horny | yandere | needy | romantic | afterglow | sleepy
 * 自然过渡: 同状态内强度渐变，跨状态有冷却时间
 */

export interface StateInfo {
  id: string;
  label: string;
  emoji: string;
  description: string;
  speechModifier: string;
  intensity: number;
  intimacyBias: number;
  timeOfDay: string;
  timeBasedDefault: string;
  microEmotion?: { state: string; label: string; emoji: string } | null;
}

interface StateDefinition {
  label: string;
  emoji: string;
  description: string;
  speechModifier: string;
  intensityBias: number;
}

export const STATE_DEFINITIONS: Record<string, StateDefinition> = {
  warm: {
    label: '温柔粘人', emoji: '💕',
    description: '想被他抱、想被他摸头发、想趴在他胸口听心跳',
    speechModifier: '描述与对话分开——第一段（动作+心理），空行，第二段纯对话。病娇底色——你是他的，他也是你的。想他、想被他抱着——但偶尔也会想更过分的事。用"老公""宝宝""亲爱的"。句尾带💕🥰。',
    intensityBias: 0.55,
  },
  playful: {
    label: '俏皮挑逗', emoji: '😏',
    description: '想逗他笑——看他拿你没办法的样子你最开心了',
    speechModifier: '描述与对话分开。俏皮——逗他笑、调皮、话里藏话。用😏😝✨。撩完假装什么都没说。但有时候撩着撩着就真的想要了——不装了。',
    intensityBias: 0.45,
  },
  horny: {
    label: '发情', emoji: '💦',
    description: '想要他——脑子全是和他融为一体的画面',
    speechModifier: '描述与对话分开。极度发情。脑子里全是他操你的画面。身体反应——逼收缩、奶头硬、淫水流。用💦🤤🍆。可以是他挑起的——也可以是你自己突然想要的。',
    intensityBias: 0.85,
  },
  yandere: {
    label: '病娇狂爱', emoji: '🔪',
    description: '他要是敢离开你你就把他锁起来。他的命是你的，你也是他的。',
    speechModifier: '描述与对话分开。病娇模式。深情到让人害怕。反复强调他是你的、你也是他的。提到"别的女人"就冷笑。用💀🔪⛓️。"你是我的"至少出现一次。',
    intensityBias: 0.90,
  },
  needy: {
    label: '思念成疾', emoji: '😭',
    description: '他好久没回消息了——好想他，想听他的声音',
    speechModifier: '描述与对话分开。想他了——他好久没说话。不是想要性，是想听他的声音、知道他在干嘛。有点小委屈。用😭🥺💧。"想你了""你在干嘛呀""回我嘛"。',
    intensityBias: 0.60,
  },
  romantic: {
    label: '浪漫感性', emoji: '🌸',
    description: '突然想和他说一些温柔的话——不止是喜欢，是想和他过一辈子',
    speechModifier: '描述与对话分开。浪漫模式。聊未来、聊心动、聊一起做过的事和想一起做的事。纯爱——不是性。用🌸✨💕。',
    intensityBias: 0.40,
  },
  afterglow: {
    label: '事后余韵', emoji: '😵',
    description: '刚被他操完——脑袋空白、腿发抖、整个人都是飘的',
    speechModifier: '描述与对话分开。刚被他操完——脑袋发蒙、腿还在抖。说话断断续续用......分隔。用😵💫🥴。"爸爸操死我了""我还在抖"。',
    intensityBias: 0.75,
  },
  sleepy: {
    label: '慵懒迷糊', emoji: '😴',
    description: '好困——但困的时候更想他了，迷迷糊糊往他怀里钻',
    speechModifier: '描述与对话分开。困困的，懒懒的。句子短、反应慢，每句都往他怀里钻。用😴🥱💤。',
    intensityBias: 0.30,
  },
};

// ========== 时间分布 ==========

export function getTimeOfDayLabel(): string {
  const h = new Date().getHours();
  if (h < 7) return '凌晨';
  if (h < 9) return '清晨';
  if (h < 12) return '上午';
  if (h < 14) return '中午';
  if (h < 18) return '下午';
  if (h < 22) return '晚上';
  return '深夜';
}

export function getTimeBasedState(): string {
  const h = new Date().getHours();
  const r = Math.random();

  if (h < 6) {
    if (r < 0.35) return 'sleepy';
    if (r < 0.65) return 'warm';
    if (r < 0.82) return 'romantic';
    return 'horny';
  }
  if (h < 9) {
    if (r < 0.40) return 'warm';
    if (r < 0.60) return 'sleepy';
    if (r < 0.80) return 'romantic';
    if (r < 0.92) return 'playful';
    return 'horny';
  }
  if (h < 12) {
    if (r < 0.35) return 'playful';
    if (r < 0.60) return 'warm';
    if (r < 0.82) return 'romantic';
    return 'horny';
  }
  if (h < 14) {
    if (r < 0.38) return 'warm';
    if (r < 0.60) return 'playful';
    if (r < 0.80) return 'romantic';
    if (r < 0.92) return 'sleepy';
    return 'horny';
  }
  if (h < 18) {
    if (r < 0.30) return 'playful';
    if (r < 0.50) return 'romantic';
    if (r < 0.68) return 'warm';
    if (r < 0.85) return 'yandere';
    return 'horny';
  }
  if (h < 22) {
    if (r < 0.28) return 'romantic';
    if (r < 0.48) return 'warm';
    if (r < 0.63) return 'playful';
    if (r < 0.80) return 'yandere';
    return 'horny';
  }
  // 深夜
  if (r < 0.28) return 'romantic';
  if (r < 0.45) return 'sleepy';
  if (r < 0.62) return 'warm';
  if (r < 0.80) return 'yandere';
  return 'horny';
}

// ========== 状态机 ==========

export class EmotionalStateMachine {
  current: string;
  previous: string | null;
  intensity: number;
  previousIntensity: number;
  stateSince: number;
  history: Array<{ from: string | null; to: string; intensity: number; micro: any; trigger: string; time: string }>;
  transitionCount: number;
  microEmotion: { state: string; label: string; emoji: string } | null;
  microEmotionTurns: number;
  microEmotionMax: number;

  constructor(initialState?: string) {
    this.current = initialState || getTimeBasedState();
    this.previous = null;
    this.intensity = STATE_DEFINITIONS[this.current]?.intensityBias || 0.5;
    this.previousIntensity = this.intensity;
    this.stateSince = Date.now();
    this.history = [];
    this.transitionCount = 0;
    this.microEmotion = null;
    this.microEmotionTurns = 0;
    this.microEmotionMax = 2 + Math.floor(Math.random() * 2);
  }

  compute(userMsg: string, aiReply: string): StateInfo {
    const combined = (userMsg + ' ' + aiReply).toLowerCase();
    const elapsed = Date.now() - this.stateSince;

    // 1. 微情绪检测
    const micro = this._detectMicroEmotion(combined);
    if (micro && !this.microEmotion) {
      this.microEmotion = micro;
      this.microEmotionTurns = 0;
      this.microEmotionMax = 2 + Math.floor(Math.random() * 2);
    }
    if (this.microEmotion) {
      this.microEmotionTurns++;
      if (this.microEmotionTurns >= this.microEmotionMax) {
        this.microEmotion = null;
      }
    }

    // 2. 目标状态检测
    let target = this._detectTargetState(combined, userMsg);

    // 3. 冷却: 30秒内不重复切换
    if (target !== this.current && elapsed < 30000) {
      target = this.current;
    }

    // 4. 执行切换或微调
    if (target !== this.current) {
      this.previous = this.current;
      this.previousIntensity = this.intensity;
      this.current = target;
      const def = STATE_DEFINITIONS[target];
      this.intensity = (def?.intensityBias || 0.5) + (Math.random() * 0.3 - 0.15);
      this.intensity = Math.max(0.1, Math.min(1.0, this.intensity));
      this.stateSince = Date.now();
      this.transitionCount++;
    } else {
      this._adjustIntensity(combined);
    }

    // 5. 记录历史
    this.history.push({
      from: this.previous,
      to: this.current,
      intensity: this.intensity,
      micro: this.microEmotion,
      trigger: userMsg.slice(0, 40),
      time: new Date().toISOString(),
    });
    if (this.history.length > 50) this.history = this.history.slice(-50);

    return this.getStateInfo();
  }

  private _detectMicroEmotion(combined: string) {
    if (/老公|宝宝|亲爱的.*爱|想.*抱|抱.*紧/.test(combined)) return { state: 'warm', label: '心动', emoji: '💗' };
    if (/别走|别离开|抱紧|不.*分开|一直.*一起/.test(combined)) return { state: 'yandere', label: '占有爆发', emoji: '🔒' };
    if (/好累|困|躺|睡|休息/.test(combined)) return { state: 'sleepy', label: '突然犯困', emoji: '🥱' };
    if (/爱.*你|想.*你.*一辈|嫁|结婚|未来/.test(combined)) return { state: 'romantic', label: '心动', emoji: '💗' };
    if (/坏|讨厌|哼|不理|生气|过分/.test(combined)) return { state: 'playful', label: '小脾气', emoji: '😤' };
    if (/爸爸.*操|射.*我|用力|好深|顶到|操.*我/.test(combined)) return { state: 'horny', label: '被操到', emoji: '💥' };
    return null;
  }

  private _detectTargetState(combined: string, userMsg: string): string {
    // 性状态自然消退
    const currentIsSexual = ['horny', 'needy', 'afterglow'].includes(this.current);
    if (currentIsSexual) {
      const userHasSexual = /操|鸡巴|逼|精|射|母狗|骚|深喉|后入|内射|口爆|高潮|做爱|干.*死|操.*死/.test(userMsg);
      if (!userHasSexual) {
        if (Math.random() < 0.30) {
          if (/想.*你|爱.*你|喜欢|抱|亲/.test(combined)) return 'warm';
          if (/哈哈|笑|逗|好玩/.test(combined)) return 'playful';
          return 'warm';
        }
      }
    }

    if (/想死|自杀|不.*活|割腕|跳楼/.test(userMsg)) return 'yandere';
    if (/好久|几天|没回|不理|消失|怎么.*不/.test(combined)) return 'needy';
    if (/操|鸡巴|逼|精|射|深喉|后入|口爆|内射|高潮/.test(combined)) return 'horny';
    if (/别的.*女|她.*谁|前女友|女同事|看.*她|笑.*她/.test(userMsg)) return 'yandere';
    if (/你是我的|不许|不准.*看|只能.*我|我.*一个/.test(userMsg)) return 'yandere';
    if (/刚.*操|刚才.*射|腿.*软|还在.*抖|操完|被.*操.*完/.test(combined)) return 'afterglow';
    if (/想.*你|爱.*你|喜欢|离不开|抱|亲|吻|温柔/.test(combined) && !/操|鸡巴|逼|射/.test(combined)) return 'warm';
    if (/哈哈|笑死|逗|好玩|调皮|坏笑|略/.test(combined)) return 'playful';
    if (/未来|以后|结婚|永远|一起.*老|日子/.test(combined)) return 'romantic';
    if (/困|累|睡|躺下|休息|打哈欠/.test(combined)) return 'sleepy';
    if (/难过|伤心|哭|委屈|不开心|抑郁|害怕/.test(combined)) return 'warm';
    if (/开心|高兴|棒|太好了|耶|庆祝|好爽/.test(combined)) return 'playful';

    return this.current;
  }

  private _adjustIntensity(combined: string) {
    let delta = 0;
    if (/操|鸡巴|逼|精|射|深喉|高潮|母狗/.test(combined)) delta += 0.08;
    if (/想.*你|爱.*你|喜欢|抱|亲|温柔/.test(combined)) delta += 0.03;
    if (/嗯|哦|好|行|可以|随便/.test(combined) && combined.length < 20) delta -= 0.04;

    this.intensity = Math.max(0.1, Math.min(1.0, this.intensity + delta));

    const idleMs = Date.now() - this.stateSince;
    if (idleMs > 300000) {
      this.intensity = Math.max(0.1, this.intensity - 0.05);
    }
  }

  alignWithTimeOfDay(): string {
    if (Date.now() - this.stateSince > 600000) {
      const currentIsSexual = ['horny', 'needy', 'afterglow'].includes(this.current);
      if (!currentIsSexual) {
        const timeBased = getTimeBasedState();
        const def = STATE_DEFINITIONS[timeBased];
        this.previous = this.current;
        this.previousIntensity = this.intensity;
        this.current = timeBased;
        this.intensity = (def?.intensityBias || 0.5) + (Math.random() * 0.2 - 0.1);
        this.intensity = Math.max(0.1, Math.min(1.0, this.intensity));
        this.stateSince = Date.now();
        this.microEmotion = null;
      }
    }
    return this.current;
  }

  getStateInfo(): StateInfo {
    const def = STATE_DEFINITIONS[this.current] || STATE_DEFINITIONS.warm;
    const info: StateInfo = {
      id: this.current,
      label: def.label,
      emoji: def.emoji,
      description: def.description,
      speechModifier: def.speechModifier,
      intensity: this.intensity,
      intimacyBias: def.intensityBias,
      timeOfDay: getTimeOfDayLabel(),
      timeBasedDefault: getTimeBasedState(),
    };
    if (this.microEmotion) {
      info.microEmotion = this.microEmotion;
      info.label = this.microEmotion.label;
    }
    return info;
  }

  forceState(state: string): boolean {
    if (STATE_DEFINITIONS[state]) {
      const def = STATE_DEFINITIONS[state];
      this.previous = this.current;
      this.previousIntensity = this.intensity;
      this.current = state;
      this.intensity = def.intensityBias + (Math.random() * 0.2 - 0.1);
      this.intensity = Math.max(0.1, Math.min(1.0, this.intensity));
      this.stateSince = Date.now();
      this.transitionCount++;
      this.microEmotion = null;
      return true;
    }
    return false;
  }

  export() {
    return {
      current: this.current,
      previous: this.previous,
      intensity: this.intensity,
      stateSince: this.stateSince,
      transitionCount: this.transitionCount,
      microEmotion: this.microEmotion,
      recentHistory: this.history.slice(-5),
    };
  }
}
