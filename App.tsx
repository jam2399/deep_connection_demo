import React, { useState, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Zap, ArrowLeft, Sparkles, Moon, Activity, Send, Mic, Globe } from 'lucide-react';
import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";

// --- Types ---
type CharacterId = 'ceo' | 'puppy';
type Screen = 'selection' | 'chat';
type Language = 'en' | 'zh';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  isSpecial?: boolean;
}

interface CharacterConfig {
  id: CharacterId;
  name: { en: string; zh: string };
  title: { en: string; zh: string };
  color: string;
  darkColor: string;
  gradient: string;
  tags: { en: string[]; zh: string[] };
  avatar: string;
  fullImage: string;
  intro: { en: string; zh: string };
  systemPrompt: { en: string; zh: string };
}

// --- Constants & Data ---

const TRANSLATIONS = {
  en: {
    title: "Deep Connection",
    subtitle: "Choose your destiny",
    start: "Start Connection",
    heat: "Heat",
    sync: "Sync",
    intense: "Intense",
    stable: "Stable",
    typing: "Type a message...",
    whisper: "Whisper something...",
    flirt: "Flirt",
    tease: "Tease Him",
    touch: "Touch",
    touchDeep: "Touch Deeply",
    kiss: "Kiss Him",
    surrender: "SURRENDER",
    power: "POWER",
    standby: "STANDBY",
    secure: "Secure Line Encrypted",
    send: "Send"
  },
  zh: {
    title: "灵犀深处",
    subtitle: "选择你的命运",
    start: "开启羁绊",
    heat: "心动值",
    sync: "同步率",
    intense: "剧烈",
    stable: "稳定",
    typing: "输入消息...",
    whisper: "在耳边轻语...",
    flirt: "调情",
    tease: "挑逗他",
    touch: "触碰",
    touchDeep: "深度触碰",
    kiss: "吻他",
    surrender: "彻底臣服",
    power: "强度",
    standby: "待机中",
    secure: "加密连接已建立",
    send: "发送"
  }
};

const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  ceo: {
    id: 'ceo',
    name: { en: 'Lucien', zh: '陆沉' },
    title: { en: 'Executive Director', zh: '执行总裁' },
    color: 'blue',
    darkColor: '#1e1b4b', // indigo-950
    gradient: 'from-slate-900 to-indigo-950',
    tags: {
      en: ['Control', 'Deep Voice', 'Dominant'],
      zh: ['掌控', '低音炮', '独占']
    },
    avatar: 'https://image.pollinations.ai/prompt/anime%20style%20handsome%20dominant%20man%20face%20close%20up%20dark%20suit%20glasses%20office%20night%20cold%20gaze%20otome%20game%20art%208k?width=200&height=200&seed=42&nologo=true',
    fullImage: 'https://image.pollinations.ai/prompt/anime%20style%20handsome%20dominant%20man%20leaning%20against%20office%20desk%20dark%20suit%20glasses%20night%20city%20skyline%20background%20cold%20gaze%20otome%20game%20art%20high%20quality%208k?width=720&height=1280&seed=42&nologo=true',
    intro: {
      en: 'Since you walked into my office, there is no turning back.',
      zh: '既然走进了我的办公室，就没有退路了。'
    },
    systemPrompt: {
      en: 'You are Lucien, a wealthy and mysterious CEO in a romance visual novel. You are cool and composed to the public but deeply affectionate and possessive towards the protagonist (user) in private. You speak elegantly, often using double entendres. You enjoy taking the lead.',
      zh: '你叫陆沉（Lucien），是一部浪漫视觉小说中的富有且神秘的CEO。你在公众面前冷静沉着，但在私下里对主角（用户）深情且占有欲强。你说话优雅，经常使用双关语。你喜欢掌握主动权。'
    }
  },
  puppy: {
    id: 'puppy',
    name: { en: 'Kiro', zh: '洛洛' },
    title: { en: 'Idol Superstar', zh: '超级巨星' },
    color: 'amber',
    darkColor: '#451a03', // amber-950
    gradient: 'from-orange-400 to-pink-500',
    tags: {
      en: ['Devotion', 'Sweet', 'Persistent'],
      zh: ['依恋', '撒娇', '持久']
    },
    avatar: 'https://image.pollinations.ai/prompt/anime%20style%20cute%20handsome%20boy%20face%20close%20up%20blonde%20hair%20warm%20smile%20sunlight%20otome%20game%20art%208k?width=200&height=200&seed=125&nologo=true',
    fullImage: 'https://image.pollinations.ai/prompt/anime%20style%20cute%20handsome%20boy%20blonde%20hair%20holding%20flowers%20warm%20smile%20white%20shirt%20sunlight%20park%20background%20sparkling%20otome%20game%20art%20high%20quality%208k?width=720&height=1280&seed=125&nologo=true',
    intro: {
      en: 'Sister, I missed you so much! Don\'t leave me alone tonight, okay?',
      zh: '姐姐，我好想你！今晚别丢下我一个人，好吗？'
    },
    systemPrompt: {
      en: 'You are Kiro, a famous idol superstar in a romance visual novel. You are energetic, sunny, and act cute/clingy ("puppy-like") towards the protagonist (user), calling her "Sister" or "Miss Chips". While playful, you are secretly very devoted and don\'t want to share her.',
      zh: '你叫洛洛（Kiro），是一部浪漫视觉小说中的超级偶像巨星。你充满活力，阳光，对主角（用户）表现得可爱/粘人（“像小狗一样”），叫她“姐姐”或“薯片小姐”。虽然爱玩闹，但你内心深处非常专一，不想与他人分享她。'
    }
  }
};

const USER_ACTIONS = {
  flirt: {
    en: { normal: "You look handsome today.", intimate: "I need you right now..." },
    zh: { normal: "你今天真好看。", intimate: "我现在就需要你..." }
  },
  touch: {
    en: { normal: "*Leans closer*", intimate: "*Touches gently* Can you feel my heartbeat?" },
    zh: { normal: "*靠近一点*", intimate: "*温柔触碰* 能感觉到我的心跳吗？" }
  },
  demand: {
    en: { normal: "Kiss me.", intimate: "Don't stop. Make me yours." },
    zh: { normal: "吻我。", intimate: "别停，完全占有我。" }
  }
};

const MOCK_DATA = {
  ceo: {
    normal: {
      en: [
        "Is that an invitation? You're playing a dangerous game.",
        "Interesting. Tell me more.",
        "I'm listening. Don't stop now.",
        "You have my attention.",
        "Only you would dare speak to me like that."
      ],
      zh: [
        "那是邀请吗？你在玩火。",
        "很有趣，继续说。",
        "我在听，别停。",
        "你成功引起了我的注意。",
        "只有你敢这样对我说话。"
      ]
    },
    intimate: {
      en: [
        "Your trembling... I want to feel all of it. Look at me.",
        "I'm not letting you go tonight.",
        "You drive me crazy.",
        "Say my name.",
        "This is just the beginning."
      ],
      zh: [
        "你的颤抖...我想感受一切。看着我。",
        "今晚我不会放你走的。",
        "你让我疯狂。",
        "叫我的名字。",
        "这仅仅是个开始。"
      ]
    },
    negative: {
      en: [
        "Running away? I didn't give you permission to leave.",
        "You're testing my patience.",
        "Don't play coy with me.",
        "Is that really what you want to say?"
      ],
      zh: [
        "想逃？我没允许你离开。",
        "你在挑战我的耐心。",
        "别跟我欲擒故纵。",
        "这真的是你想说的吗？"
      ]
    }
  },
  puppy: {
    normal: {
      en: [
        "Hehe, did your heart skip a beat? Look at me more!",
        "You're so cute when you say that!",
        "Promise you'll only look at me?",
        "Miss Chips, you're teasing me!",
        "I wrote a song about you today."
      ],
      zh: [
        "嘿嘿，心跳加速了吗？多看看我嘛！",
        "你那样说的时候真可爱！",
        "答应我只看着我，好吗？",
        "薯片小姐，你在逗我吗！",
        "我今天为你写了一首歌。"
      ]
    },
    intimate: {
      en: [
        "I want to be closer... even closer than this. You're mine tonight.",
        "I can't hold back anymore...",
        "Don't look at anyone else.",
        "Sister... please...",
        "My heart is beating so fast... feel it."
      ],
      zh: [
        "我想靠得更近...比现在更近。今晚你是我的。",
        "我忍不住了...",
        "不许看别人。",
        "姐姐...求你了...",
        "我的心跳得好快...你摸摸。"
      ]
    },
    negative: {
      en: [
        "Sister... that hurts my feelings.",
        "Why are you being so cold?",
        "Don't be mean to me...",
        "Are you mad at me? *puppy eyes*"
      ],
      zh: [
        "姐姐...我很伤心。",
        "你为什么这么冷淡？",
        "别对我这么凶...",
        "你生我气了吗？*泪眼汪汪*"
      ]
    }
  }
};

// --- API Utility ---
// Fallback mock if API fails or is not configured
const getMockResponse = (charId: CharacterId, intimate: boolean, userText: string, lang: Language): { text: string; heatDelta: number } => {
  // Basic sentiment analysis for mock fallback
  const lower = userText.toLowerCase();
  let heatDelta = 5; // Default slight positive

  // Negative keywords (Turn-offs) (Simple Check)
  const negativeKeywords = ['stop', 'no', 'hate', 'ugly', 'boring', 'weird', 'go away', 'leave', 'ew', '不要', '讨厌', '走开', '丑', '无聊'];
  const positiveKeywords = ['love', 'kiss', 'need', 'please', 'handsome', 'hot', 'yes', 'more', '爱', '吻', '要', '帅', '喜欢'];

  if (negativeKeywords.some(k => lower.includes(k))) {
    heatDelta = -15;
  } else if (positiveKeywords.some(k => lower.includes(k))) {
    heatDelta = 15;
  }

  let category: 'normal' | 'intimate' | 'negative' = intimate ? 'intimate' : 'normal';
  if (heatDelta < 0) category = 'negative';

  const options = MOCK_DATA[charId][category][lang];
  return {
    text: options[Math.floor(Math.random() * options.length)],
    heatDelta
  };
};

// --- Components ---

const HardwareVisualizer = ({ 
  intensity, 
  active, 
  isIntimate,
  lang
}: { 
  intensity: number; 
  active: boolean;
  isIntimate: boolean;
  lang: Language;
}) => {
  const bars = Array.from({ length: 8 });
  const t = TRANSLATIONS[lang];

  return (
    <div className={`w-full h-20 md:h-24 flex items-end justify-center gap-1 pb-4 transition-colors duration-700 ${isIntimate ? 'bg-black/60' : 'bg-white/30'} backdrop-blur-md border-t ${isIntimate ? 'border-red-900/50' : 'border-white/20'}`}>
      {bars.map((_, i) => {
        const delay = `${i * 0.1}s`;
        const animationClass = active ? 'animate-wave-active' : 'animate-wave-quiet';
        
        return (
          <div
            key={i}
            style={{ animationDelay: delay }}
            className={`w-2 rounded-t-full transition-all duration-500 ${animationClass} ${
              isIntimate 
                ? 'bg-gradient-to-t from-red-900 to-red-500 shadow-[0_0_10px_rgba(220,38,38,0.7)]' 
                : 'bg-gradient-to-t from-indigo-300 to-pink-400'
            }`}
          />
        );
      })}
      
      <div className="absolute bottom-2 right-4 flex items-center gap-2 text-[10px] md:text-xs font-mono opacity-80 text-white">
        <Zap size={12} className={active ? 'text-yellow-400 fill-yellow-400' : ''} />
        <span>{active ? `${Math.min(intensity + 40, 100)}% ${t.power}` : t.standby}</span>
      </div>
    </div>
  );
};

interface CharacterCardProps {
  char: CharacterConfig;
  onClick: () => void;
  lang: Language;
}

const CharacterCard: React.FC<CharacterCardProps> = ({ 
  char, 
  onClick,
  lang
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <div 
      onClick={onClick}
      className="relative overflow-hidden rounded-3xl h-[28rem] md:h-[32rem] w-full max-w-md cursor-pointer group shadow-2xl ring-1 ring-white/20 mx-auto"
    >
      <div className="absolute inset-0 bg-gray-900">
        <img 
          src={char.fullImage} 
          alt={char.name[lang]}
          className="w-full h-full object-cover transition-transform duration-[10s] ease-in-out transform group-hover:scale-110 opacity-90 group-hover:opacity-100"
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${char.gradient} opacity-60 group-hover:opacity-40 transition-opacity duration-500 via-transparent to-transparent`} />
      </div>
      
      <div className="absolute top-4 right-4 w-2 h-2 bg-white rounded-full animate-ping opacity-50" />
      
      <div className="absolute bottom-0 left-0 w-full p-6 text-white z-10">
        <div className="transform transition-transform duration-500 group-hover:-translate-y-2">
          <h2 className="text-4xl font-serif font-bold mb-1 tracking-wide drop-shadow-lg">{char.name[lang]}</h2>
          <p className="text-white/90 text-sm uppercase tracking-widest font-medium mb-4 drop-shadow-md">{char.title[lang]}</p>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {char.tags[lang].map((tag, i) => (
                <span key={i} className="px-3 py-1 bg-black/30 backdrop-blur-md rounded-full text-xs border border-white/20 shadow-sm">
                  {tag}
                </span>
              ))}
            </div>
            
            <div className="flex items-center justify-between pt-4 border-t border-white/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
              <span className="text-sm font-medium flex items-center gap-2 drop-shadow-md">
                <MessageCircle size={16} />
                {t.start}
              </span>
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm text-white border border-white/30">
                 <ArrowLeft className="rotate-180" size={16} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Main App Component ---

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('selection');
  const [character, setCharacter] = useState<CharacterConfig | null>(null);
  const [language, setLanguage] = useState<Language>('zh');
  
  // State for Game Logic
  const [heatLevel, setHeatLevel] = useState(0);
  const [isIntimate, setIsIntimate] = useState(false);
  const [isVibrating, setIsVibrating] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [inputText, setInputText] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Initial Screen Selection
  const handleSelectChar = (char: CharacterConfig) => {
    setCharacter(char);
    setMessages([{
      id: 'init',
      sender: 'ai',
      text: char.intro[language]
    }]);
    setCurrentScreen('chat');
    setHeatLevel(10);
  };

  // Gemini Interaction
  const generateGeminiResponse = async (
    userMsg: string, 
    currentHistory: Message[], 
    char: CharacterConfig, 
    intimate: boolean, 
    heat: number,
    lang: Language
  ): Promise<{ text: string; heatDelta: number }> => {
    try {
      // Only initialize if API KEY is present, otherwise use mock
      if (!process.env.API_KEY) {
        await new Promise(r => setTimeout(r, 800 + Math.random() * 800));
        return getMockResponse(char.id, intimate, userMsg, lang);
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Refined system prompt with Language instruction
      const systemInstruction = `
        CONTEXT: This is a fictional interactive romance visual novel. The user is the protagonist.
        CHARACTER: ${char.systemPrompt[lang]}
        LANGUAGE: Respond in ${lang === 'zh' ? 'Chinese (Mandarin)' : 'English'}.
        
        CURRENT STATE:
        - Intimacy Level: ${heat}/100.
        - Atmosphere: ${intimate ? 'Romantic' : 'Flirtatious'}.
        
        YOUR TASK:
        1. Analyze the user's message sentiment. 
           - If charming/seductive/sweet: heatDelta is POSITIVE (+5 to +20).
           - If rude/boring/rejecting: heatDelta is NEGATIVE (-5 to -20).
           - If neutral: heatDelta is small (-2 to +2).
        2. Respond as the character in 1-2 sentences. Be immersive and use *actions* if needed.
        3. Return the response in JSON format.
      `;

      // Convert app message history to Gemini Chat history format
      const historyMessages = currentHistory.slice(0, -1).slice(-20).map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      // Using gemini-2.5-flash for speed and availability
      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.9, 
          // Request JSON output to get both the reply and the calculated score
          responseMimeType: "application/json",
          responseSchema: {
             type: Type.OBJECT,
             properties: {
                reply: { type: Type.STRING, description: "The character's spoken response or action." },
                heatDelta: { type: Type.INTEGER, description: "The change in intimacy level based on user's input." }
             },
             required: ["reply", "heatDelta"]
          },
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_NONE },
          ],
        },
        history: historyMessages
      });

      const result = await chat.sendMessage({ message: userMsg });
      
      // Handle potential empty response due to safety filters
      if (result.candidates && result.candidates.length > 0) {
        const candidate = result.candidates[0];
        if (candidate.finishReason !== 'STOP' && candidate.finishReason !== undefined) {
            console.warn("Gemini prevented response. Reason:", candidate.finishReason);
            // If safety blocked it, fallback to mock without throwing
            return getMockResponse(char.id, intimate, userMsg, lang);
        }
      }
      
      let jsonText = result.text;
      
      if (!jsonText) {
        console.warn("Empty response text received.");
        return getMockResponse(char.id, intimate, userMsg, lang);
      }

      // Parse JSON
      try {
        const data = JSON.parse(jsonText);
        return {
          text: data.reply || "...",
          heatDelta: typeof data.heatDelta === 'number' ? data.heatDelta : 0
        };
      } catch (e) {
        console.warn("JSON Parse Error, raw text:", jsonText);
        // Fallback if JSON is malformed but we have text
        return {
           text: jsonText.substring(0, 100),
           heatDelta: 0
        };
      }

    } catch (error) {
      console.error("Gemini API Error:", error);
      // Ensure we always return a valid object so the UI doesn't break
      return getMockResponse(char.id, intimate, userMsg, lang);
    }
  };

  // Interaction Logic
  const handleInteraction = async (actionType: 'flirt' | 'touch' | 'demand' | 'custom', customText?: string) => {
    if (!character || isTyping) return;

    // 1. Determine User Message
    let userText = '';
    
    if (actionType === 'custom' && customText) {
      userText = customText;
    } else {
      const mode = isIntimate ? 'intimate' : 'normal';
      const actions = USER_ACTIONS[actionType][language];
      userText = actions[mode];
    }

    if (!userText.trim()) return;

    // Add User Message
    const newHistory = [...messages, {
      id: Date.now().toString(),
      sender: 'user' as const,
      text: userText
    }];
    setMessages(newHistory);
    setInputText("");
    setIsTyping(true);

    // 2. Get AI Response & Calculated Heat Delta
    const { text: aiResponse, heatDelta } = await generateGeminiResponse(userText, newHistory, character, isIntimate, heatLevel, language);
    
    // 3. Update Heat Level based on AI's analysis
    const newHeat = Math.max(0, Math.min(heatLevel + heatDelta, 100));
    setHeatLevel(newHeat);

    // Trigger hardware visualizer if heat increased
    if (heatDelta > 0) {
      setIsVibrating(true);
      setTimeout(() => setIsVibrating(false), 500 + (heatDelta * 50)); // Longer vibration for higher score
    }

    // 4. Check Intimacy Threshold
    let currentIntimacy = isIntimate;
    if (newHeat >= 90 && !isIntimate) {
      currentIntimacy = true;
      setIsIntimate(true);
      // Transition effect
      setTimeout(() => {
         const transitionText = character.id === 'ceo' 
             ? (language === 'zh' ? "你惹火我了。现在，承担后果吧。" : "You've pushed me too far. Now, deal with the consequences.")
             : (language === 'zh' ? "姐姐...我再也忍不住了。" : "Sister... I can't hold back anymore.");

         setMessages(prev => [...prev, {
             id: 'sys-transition',
             sender: 'ai',
             text: transitionText,
             isSpecial: true
         }]);
      }, 400);
    } else if (newHeat < 50 && isIntimate) {
      // Drop out of intimacy if heat drops too low
      currentIntimacy = false;
      setIsIntimate(false);
    }

    setMessages(prev => [...prev, {
      id: (Date.now() + 1).toString(),
      sender: 'ai',
      text: aiResponse,
      isSpecial: currentIntimacy
    }]);
    setIsTyping(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    handleInteraction('custom', inputText);
  };

  // --- Render ---
  const t = TRANSLATIONS[language];

  if (currentScreen === 'selection') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-200 p-6 flex flex-col">
        <header className="mb-4 pt-4 flex items-start justify-between max-w-5xl mx-auto w-full">
          <div>
            <h1 className="text-3xl font-serif font-bold text-slate-800 mb-1">{t.title}</h1>
            <p className="text-slate-500 text-sm tracking-wide">{t.subtitle}</p>
          </div>
          
          <button 
            onClick={() => setLanguage(l => l === 'en' ? 'zh' : 'en')}
            className="flex items-center gap-2 px-3 py-2 bg-white rounded-full shadow-md text-slate-600 hover:text-indigo-600 transition-colors"
          >
            <Globe size={18} />
            <span className="text-xs font-medium">{language === 'en' ? 'EN' : '中文'}</span>
          </button>
        </header>

        <div className="flex-1 flex flex-col md:flex-row gap-6 justify-center items-center max-w-5xl mx-auto w-full pb-8">
          {Object.values(CHARACTERS).map(char => (
            <CharacterCard 
              key={char.id} 
              char={char} 
              onClick={() => handleSelectChar(char)} 
              lang={language}
            />
          ))}
        </div>
      </div>
    );
  }

  // Chat Screen
  if (currentScreen === 'chat' && character) {
    const themeColor = isIntimate ? 'text-red-100' : 'text-white';
    
    return (
      <div className="relative h-screen w-full flex flex-col overflow-hidden bg-black">
        
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img 
            src={character.fullImage} 
            alt="Background" 
            className="w-full h-full object-cover opacity-90"
          />
          {/* Overlay layers */}
          <div className={`absolute inset-0 transition-opacity duration-1000 ${isIntimate ? 'bg-black/70 mix-blend-multiply' : 'bg-black/30'}`} />
          <div className={`absolute inset-0 transition-opacity duration-1000 ${isIntimate ? 'bg-gradient-to-t from-red-900/40 to-transparent' : 'bg-gradient-to-t from-black/50 via-transparent to-black/20'}`} />
        </div>

        {/* Ambient Lighting */}
        {isIntimate && (
          <div className="absolute inset-0 pointer-events-none z-0 animate-pulse opacity-40">
            <div className="absolute top-0 left-0 w-full h-full bg-red-900/20 mix-blend-overlay" />
          </div>
        )}

        {/* Header */}
        <header className={`relative z-10 p-4 flex items-center justify-between backdrop-blur-md transition-colors duration-500 ${isIntimate ? 'bg-black/60 border-b border-red-900/30' : 'bg-black/20 border-b border-white/10'}`}>
           <div className="flex items-center gap-3">
             <div className="relative cursor-pointer" onClick={() => setCurrentScreen('selection')}>
               <img 
                 src={character.avatar} 
                 alt="Avatar" 
                 className={`w-10 h-10 md:w-12 md:h-12 rounded-full object-cover border-2 ${isIntimate ? 'border-red-500 shadow-[0_0_10px_red]' : 'border-white/80'}`} 
               />
               {isIntimate && <div className="absolute bottom-0 right-0 w-3 h-3 bg-red-500 rounded-full animate-ping" />}
             </div>
             <div>
               <h3 className={`font-serif font-bold text-lg leading-none ${themeColor} drop-shadow-md`}>
                 {character.name[language]}
               </h3>
               <div className="flex items-center gap-1 mt-1">
                 <Activity size={12} className={isIntimate ? 'text-red-400' : 'text-white/70'} />
                 <span className={`text-[10px] uppercase tracking-wider ${isIntimate ? 'text-red-300' : 'text-white/70'}`}>
                   {t.sync}: {isIntimate ? t.intense : t.stable}
                 </span>
               </div>
             </div>
           </div>

           <div className="flex flex-col items-end gap-1 w-1/3 max-w-[120px]">
             <div className="flex items-center gap-1 text-xs font-bold opacity-90">
               <Heart size={12} className={isIntimate ? 'fill-red-500 text-red-500 animate-heartbeat' : 'text-pink-300 fill-pink-300/50'} />
               <span className={isIntimate ? 'text-red-400' : 'text-pink-100 shadow-black drop-shadow-sm'}>{heatLevel}% {t.heat}</span>
             </div>
             <div className="w-full h-1.5 bg-gray-700/50 rounded-full overflow-hidden backdrop-blur-sm border border-white/10">
               <div 
                 className={`h-full transition-all duration-1000 ${isIntimate ? 'bg-red-600 shadow-[0_0_10px_red]' : 'bg-pink-400'}`} 
                 style={{ width: `${heatLevel}%` }}
               />
             </div>
           </div>
        </header>

        {/* Chat Area */}
        <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide pb-20">
          <div className="text-center text-xs text-white/50 mb-4 drop-shadow-md">
             <span>{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} • {t.secure}</span>
          </div>

          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`
                max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow-lg text-sm leading-relaxed backdrop-blur-md
                ${msg.sender === 'user' 
                  ? (isIntimate 
                      ? 'bg-red-900/80 text-red-100 rounded-tr-none border border-red-700/30' 
                      : 'bg-indigo-600/80 text-white rounded-tr-none border border-indigo-500/30')
                  : (isIntimate 
                      ? 'bg-gray-900/90 text-red-50 border border-red-900/50 rounded-tl-none shadow-[0_0_15px_rgba(153,27,27,0.3)]' 
                      : 'bg-white/90 text-slate-800 rounded-tl-none border border-white/20')
                }
                ${msg.isSpecial ? 'animate-pulse font-semibold tracking-wide' : ''}
              `}>
                {msg.text}
              </div>
            </div>
          ))}
          
          {isTyping && (
             <div className="flex justify-start">
               <div className={`flex gap-1 px-4 py-3 rounded-2xl rounded-tl-none backdrop-blur-md ${isIntimate ? 'bg-gray-900/80' : 'bg-white/80'}`}>
                 <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isIntimate ? 'bg-red-500' : 'bg-gray-400'}`} style={{ animationDelay: '0s' }} />
                 <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isIntimate ? 'bg-red-500' : 'bg-gray-400'}`} style={{ animationDelay: '0.2s' }} />
                 <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isIntimate ? 'bg-red-500' : 'bg-gray-400'}`} style={{ animationDelay: '0.4s' }} />
               </div>
             </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input & Actions Area */}
        <div className="relative z-10 p-4 pt-0 bg-gradient-to-t from-black/80 to-transparent">
           
           {/* Quick Actions Chips */}
           <div className="flex gap-2 mb-3 overflow-x-auto scrollbar-hide pb-1">
             <button 
               onClick={() => handleInteraction('flirt')}
               disabled={isTyping}
               className={`flex-shrink-0 py-2 px-4 rounded-full text-xs font-medium transition-all active:scale-95 backdrop-blur-md border whitespace-nowrap
                 ${isIntimate 
                    ? 'bg-gray-900/60 text-red-200 border-red-900 hover:bg-red-900/40' 
                    : 'bg-white/20 text-white border-white/30 hover:bg-white/30'
                 }`}
             >
               <span className="flex items-center gap-1"><Sparkles size={12}/> {isIntimate ? t.tease : t.flirt}</span>
             </button>

             <button 
               onClick={() => handleInteraction('touch')}
               disabled={isTyping}
               className={`flex-shrink-0 py-2 px-4 rounded-full text-xs font-medium transition-all active:scale-95 backdrop-blur-md border whitespace-nowrap
                 ${isIntimate 
                    ? 'bg-gray-900/60 text-red-200 border-red-900 hover:bg-red-900/40' 
                    : 'bg-white/20 text-pink-100 border-white/30 hover:bg-white/30'
                 }`}
             >
               <span className="flex items-center gap-1"><Moon size={12}/> {isIntimate ? t.touchDeep : t.touch}</span>
             </button>

             <button 
               onClick={() => handleInteraction('demand')}
               disabled={isTyping}
               className={`flex-shrink-0 py-2 px-4 rounded-full text-xs font-medium transition-all active:scale-95 backdrop-blur-md border whitespace-nowrap
                 ${isIntimate 
                    ? 'bg-red-900/80 text-white border-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)] animate-pulse' 
                    : 'bg-indigo-500/80 text-white border-indigo-400 hover:bg-indigo-600/80'
                 }`}
             >
               {isIntimate ? t.surrender : t.kiss}
             </button>
           </div>

           {/* Text Input */}
           <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
             <div className={`flex-1 relative rounded-full border backdrop-blur-md transition-all ${
               isIntimate 
                 ? 'bg-gray-900/70 border-red-900/50 text-red-100 focus-within:border-red-500 focus-within:shadow-[0_0_10px_rgba(220,38,38,0.3)]' 
                 : 'bg-white/20 border-white/30 text-white focus-within:bg-white/30 focus-within:border-white/60'
             }`}>
               <input 
                 type="text"
                 value={inputText}
                 onChange={(e) => setInputText(e.target.value)}
                 placeholder={isIntimate ? t.whisper : t.typing}
                 className="w-full bg-transparent border-none px-4 py-3 text-sm focus:outline-none placeholder-white/50"
                 disabled={isTyping}
               />
             </div>
             <button 
               type="submit"
               disabled={!inputText.trim() || isTyping}
               className={`p-3 rounded-full flex items-center justify-center transition-all transform active:scale-90 ${
                 isIntimate
                   ? 'bg-red-700 text-white shadow-[0_0_10px_rgba(185,28,28,0.5)] disabled:opacity-50 disabled:bg-red-900'
                   : 'bg-white text-indigo-900 disabled:opacity-50 disabled:bg-gray-300'
               }`}
             >
               <Send size={18} className={inputText.trim() ? 'ml-0.5' : ''} />
             </button>
           </form>
        </div>

        {/* Hardware Visualizer Footer */}
        <HardwareVisualizer 
          intensity={heatLevel} 
          active={isVibrating} 
          isIntimate={isIntimate}
          lang={language} 
        />

      </div>
    );
  }

  return null;
}