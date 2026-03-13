import React, { useState, useEffect, useRef } from 'react';
import { 
  Layout, 
  BookOpen, 
  Calendar as CalendarIcon, 
  Settings, 
  ChevronRight, 
  Upload, 
  FileText, 
  Image as ImageIcon,
  CheckCircle2,
  ArrowLeft,
  Plus,
  X,
  Gift,
  Sparkles,
  Lock,
  Wind,
  Play,
  Smile,
  Meh,
  Frown,
  Angry,
  Heart,
  BarChart2,
  Award,
  Download,
  Flame,
  Bell,
  Clock,
  Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.STRIPE_PUBLISHABLE_KEY || '');

// Types
interface Module {
  id: number;
  day_number: number;
  title: string;
  content: string;
  task: string;
  telegraph_url: string;
  is_completed: number;
  completed_at?: string;
  content_count?: number;
  userContent?: UserContent[];
}

interface UserContent {
  id: number;
  module_id: number;
  type: 'text' | 'file';
  content?: string;
  file_path?: string;
  file_name?: string;
  created_at: string;
}

// Components
const Navbar = ({ activeTab, setActiveTab, isAdmin }: { activeTab: string, setActiveTab: (tab: any) => void, isAdmin: boolean }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 z-50 flex justify-around items-center sm:top-0 sm:bottom-auto sm:border-t-0 sm:border-b">
    <button 
      onClick={() => setActiveTab('modules')}
      className={`flex flex-col items-center gap-1 ${activeTab === 'modules' ? 'text-emerald-600' : 'text-gray-400'}`}
    >
      <BookOpen size={20} />
      <span className="text-[10px] font-medium uppercase tracking-wider">Модули</span>
    </button>
    <button 
      onClick={() => setActiveTab('calendar')}
      className={`flex flex-col items-center gap-1 ${activeTab === 'calendar' ? 'text-emerald-600' : 'text-gray-400'}`}
    >
      <CalendarIcon size={20} />
      <span className="text-[10px] font-medium uppercase tracking-wider">Календарь</span>
    </button>
    <button 
      onClick={() => setActiveTab('settings')}
      className={`flex flex-col items-center gap-1 ${activeTab === 'settings' ? 'text-emerald-600' : 'text-gray-400'}`}
    >
      <Bell size={20} />
      <span className="text-[10px] font-medium uppercase tracking-wider">Напомнить</span>
    </button>
    {isAdmin && (
      <button 
        onClick={() => setActiveTab('admin')}
        className={`flex flex-col items-center gap-1 ${activeTab === 'admin' ? 'text-emerald-600' : 'text-gray-400'}`}
      >
        <Settings size={20} />
        <span className="text-[10px] font-medium uppercase tracking-wider">Админ</span>
      </button>
    )}
  </nav>
);

const MarkdownRenderer = ({ content }: { content: string }) => {
  return (
    <div className="prose prose-emerald max-w-none text-emerald-900/80 leading-relaxed font-serif">
      <Markdown 
        rehypePlugins={[rehypeRaw]}
        components={{
          img: ({ node, ...props }) => (
            <img 
              {...props} 
              className="rounded-3xl shadow-md my-8 w-full object-cover" 
              referrerPolicy="no-referrer"
            />
          ),
          video: ({ node, ...props }) => (
            <video 
              {...props} 
              controls 
              className="rounded-3xl shadow-md my-8 w-full"
            />
          ),
          iframe: ({ node, ...props }) => (
            <div className="aspect-video my-8 rounded-3xl overflow-hidden shadow-md">
              <iframe {...props} className="w-full h-full" />
            </div>
          )
        }}
      >
        {content}
      </Markdown>
    </div>
  );
};

const StreakBadge = ({ streak }: { streak: number }) => {
  if (streak === 0) return null;

  return (
    <motion.div 
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="flex items-center gap-2 px-4 py-2 bg-sky-50 text-sky-600 rounded-full border border-sky-100 shadow-sm"
    >
      <div className="relative">
        <Flame size={18} className="fill-sky-500" />
        <motion.div 
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute inset-0 bg-sky-400 blur-md rounded-full -z-10"
        />
      </div>
      <div className="flex flex-col">
        <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Ударный режим</span>
        <span className="text-sm font-bold">{streak} {streak === 1 ? 'день' : streak < 5 ? 'дня' : 'дней'} подряд</span>
      </div>
    </motion.div>
  );
};

const Certificate = ({ onClose }: { onClose: () => void }) => {
  const [name, setName] = useState('');
  const [isGenerated, setIsGenerated] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[40px] shadow-2xl max-w-4xl w-full p-8 relative overflow-hidden"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors z-10 print:hidden"
        >
          <X size={20} />
        </button>

        {!isGenerated ? (
          <div className="text-center py-12 space-y-6">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mx-auto mb-6">
              <Award size={40} />
            </div>
            <h2 className="text-3xl font-serif text-emerald-900">Поздравляем с завершением!</h2>
            <p className="text-emerald-800/60 font-serif italic max-w-md mx-auto">
              Вы прошли весь путь к внутреннему покою. Введите ваше имя, чтобы мы подготовили ваш именной сертификат.
            </p>
            <div className="max-w-sm mx-auto space-y-4">
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ваше Имя и Фамилия"
                className="w-full bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center text-emerald-900 focus:outline-none focus:border-emerald-400 transition-colors"
              />
              <button 
                onClick={() => name.trim() && setIsGenerated(true)}
                disabled={!name.trim()}
                className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full hover:bg-emerald-700 transition-colors shadow-lg disabled:opacity-50"
              >
                Создать сертификат
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Certificate Content */}
            <div id="certificate-content" className="border-[16px] border-emerald-50 p-12 text-center relative bg-white">
              {/* Decorative elements */}
              <div className="absolute top-0 left-0 w-32 h-32 border-t-4 border-l-4 border-emerald-200/50" />
              <div className="absolute top-0 right-0 w-32 h-32 border-t-4 border-r-4 border-emerald-200/50" />
              <div className="absolute bottom-0 left-0 w-32 h-32 border-b-4 border-l-4 border-emerald-200/50" />
              <div className="absolute bottom-0 right-0 w-32 h-32 border-b-4 border-r-4 border-emerald-200/50" />

              <div className="space-y-6 py-12">
                <div className="flex justify-center mb-8">
                  <div className="w-24 h-24 rounded-full border-4 border-emerald-100 flex items-center justify-center text-emerald-600">
                    <Award size={48} />
                  </div>
                </div>
                
                <h1 className="text-sm font-bold text-emerald-600 uppercase tracking-[0.4em]">Сертификат о прохождении</h1>
                
                <div className="space-y-2">
                  <p className="text-emerald-800/40 font-serif italic text-lg">Настоящим подтверждается, что</p>
                  <h2 className="text-5xl font-serif text-emerald-900 border-b-2 border-emerald-100 inline-block px-8 py-2">{name}</h2>
                </div>

                <p className="text-emerald-800/60 font-serif italic text-xl max-w-2xl mx-auto leading-relaxed">
                  Успешно завершил(а) 14-дневный курс практик <br />
                  <span className="text-emerald-900 font-bold not-italic tracking-wider uppercase text-sm">«Справляемся с тревогой»</span>
                </p>

                <div className="pt-12 flex justify-between items-end px-12">
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-emerald-800/40 uppercase tracking-widest">Дата выдачи</p>
                    <p className="text-emerald-900 font-serif italic">{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                  <div className="text-right">
                    <div className="w-32 h-1 bg-emerald-100 mb-2 ml-auto" />
                    <p className="text-[10px] font-bold text-emerald-800/40 uppercase tracking-widest">Подпись наставника</p>
                    <p className="text-emerald-900 font-serif italic">Команда «Внутренний покой»</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 print:hidden">
              <button 
                onClick={handlePrint}
                className="flex-1 bg-emerald-600 text-white font-bold py-4 rounded-full hover:bg-emerald-700 transition-colors shadow-lg flex items-center justify-center gap-2"
              >
                <Download size={20} />
                Скачать / Печать
              </button>
              <button 
                onClick={() => setIsGenerated(false)}
                className="px-8 bg-emerald-50 text-emerald-700 font-bold py-4 rounded-full hover:bg-emerald-100 transition-colors"
              >
                Изменить имя
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

const ProgressBar = ({ modules, onShowCertificate }: { modules: Module[], onShowCertificate: () => void }) => {
  const mainModules = modules.filter(m => m.day_number <= 14);
  const completedCount = mainModules.filter(m => m.is_completed === 1 && (m.content_count || 0) > 0).length;
  const percentage = Math.round((completedCount / 14) * 100);

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border border-emerald-100/50 mb-8">
      <div className="flex justify-between items-end mb-4">
        <div>
          <h3 className="text-lg font-serif text-emerald-900">Ваш прогресс</h3>
          <p className="text-xs text-emerald-800/60 font-serif italic">
            {completedCount === 14 ? 'Курс завершен! Вы молодец!' : `Выполнено ${completedCount} из 14 заданий`}
          </p>
        </div>
        <span className="text-2xl font-serif italic text-emerald-600">{percentage}%</span>
      </div>
      <div className="h-3 bg-emerald-50 rounded-full overflow-hidden border border-emerald-100/30 mb-4">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full"
        />
      </div>

      {percentage === 100 && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={onShowCertificate}
          className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
        >
          <Award size={18} />
          Получить сертификат
        </motion.button>
      )}
    </div>
  );
};

const MoodTracker = ({ onMoodSubmit }: { onMoodSubmit?: () => void }) => {
  const [moods, setMoods] = useState<any[]>([]);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const moodOptions = [
    { icon: <Heart className="text-pink-500" />, label: 'Отлично', value: 'excellent' },
    { icon: <Smile className="text-emerald-500" />, label: 'Хорошо', value: 'good' },
    { icon: <Meh className="text-amber-500" />, label: 'Нормально', value: 'neutral' },
    { icon: <Frown className="text-blue-500" />, label: 'Грустно', value: 'sad' },
    { icon: <Angry className="text-red-500" />, label: 'Злюсь', value: 'angry' },
  ];

  const fetchMoods = async () => {
    try {
      const res = await fetch('/api/moods');
      const data = await res.json();
      setMoods(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMoods();
  }, []);

  const handleSubmit = async () => {
    if (!selectedMood) return;
    setIsSubmitting(true);
    try {
      await fetch('/api/moods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: selectedMood, note }),
      });
      setSelectedMood(null);
      setNote('');
      fetchMoods();
      if (onMoodSubmit) onMoodSubmit();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const lastMood = moods[0];
  const isToday = lastMood && new Date(lastMood.created_at).toDateString() === new Date().toDateString();

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border border-emerald-100/50 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-serif text-emerald-900">Как вы себя чувствуете?</h3>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="text-emerald-600 hover:text-emerald-700 transition-colors"
        >
          <BarChart2 size={20} />
        </button>
      </div>

      {isToday && !showHistory ? (
        <div className="text-center py-4">
          <div className="inline-flex items-center gap-3 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">
            <CheckCircle2 size={16} />
            Настроение на сегодня записано
          </div>
          <p className="mt-4 text-emerald-900/60 font-serif italic">Возвращайтесь завтра, чтобы продолжить трекинг</p>
        </div>
      ) : showHistory ? (
        <div className="space-y-4 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
          <button 
            onClick={() => setShowHistory(false)}
            className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2"
          >
            ← Назад к записи
          </button>
          {moods.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3 bg-emerald-50/50 rounded-2xl border border-emerald-100/30">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm">
                  {moodOptions.find(o => o.value === m.mood)?.icon || <Smile size={16} />}
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-900">
                    {moodOptions.find(o => o.value === m.mood)?.label}
                  </p>
                  {m.note && <p className="text-xs text-emerald-800/60 truncate max-w-[150px]">{m.note}</p>}
                </div>
              </div>
              <span className="text-[10px] text-emerald-800/40 font-bold uppercase">
                {new Date(m.created_at).toLocaleDateString()}
              </span>
            </div>
          ))}
          {moods.length === 0 && <p className="text-center text-emerald-800/40 py-8 italic">История пока пуста</p>}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between gap-2">
            {moodOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSelectedMood(option.value)}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all flex-1 ${
                  selectedMood === option.value 
                    ? 'bg-emerald-100 scale-105 shadow-sm' 
                    : 'hover:bg-emerald-50'
                }`}
              >
                <div className="text-2xl">{option.icon}</div>
                <span className="text-[10px] font-bold text-emerald-800/60 uppercase tracking-tighter">{option.label}</span>
              </button>
            ))}
          </div>

          {selectedMood && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Что повлияло на ваше состояние? (необязательно)"
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 text-emerald-900 placeholder:text-emerald-800/30 focus:outline-none focus:border-emerald-400 transition-colors text-sm min-h-[80px]"
              />
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full hover:bg-emerald-700 transition-colors shadow-md disabled:opacity-50"
              >
                Сохранить
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

const SettingsView = ({ settings, onUpdate }: { settings: any, onUpdate: (s: any) => void }) => {
  const [localSettings, setLocalSettings] = useState(settings);

  const handleSave = () => {
    onUpdate(localSettings);
  };

  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("Этот браузер не поддерживает уведомления");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      onUpdate({ ...localSettings, notifications_enabled: '1' });
      setLocalSettings({ ...localSettings, notifications_enabled: '1' });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <header className="mb-8">
        <h2 className="text-4xl font-serif font-light text-emerald-900 leading-tight">
          Настройка <br />
          <span className="italic text-emerald-600">напоминаний</span>
        </h2>
        <p className="text-emerald-800/60 mt-2 font-serif italic">Выберите удобный способ получения уведомлений</p>
      </header>

      <div className="bg-white rounded-[40px] p-8 shadow-sm border border-emerald-100/50 space-y-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Bell size={20} />
              </div>
              <div>
                <h3 className="font-bold text-emerald-900">Push-уведомления</h3>
                <p className="text-xs text-emerald-800/40">Уведомления в браузере</p>
              </div>
            </div>
            <button
              onClick={requestNotificationPermission}
              className={`px-6 py-2 rounded-full text-xs font-bold transition-all ${
                localSettings.notifications_enabled === '1'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {localSettings.notifications_enabled === '1' ? 'Включено' : 'Включить'}
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Clock size={20} />
              </div>
              <div>
                <h3 className="font-bold text-emerald-900">Время напоминания</h3>
                <p className="text-xs text-emerald-800/40">Когда присылать уведомление</p>
              </div>
            </div>
            <input
              type="time"
              value={localSettings.reminder_time}
              onChange={(e) => setLocalSettings({ ...localSettings, reminder_time: e.target.value })}
              className="w-full bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 text-emerald-900 focus:outline-none focus:border-emerald-400 transition-colors"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Mail size={20} />
              </div>
              <div>
                <h3 className="font-bold text-emerald-900">Email (бета)</h3>
                <p className="text-xs text-emerald-800/40">Для рассылки на почту</p>
              </div>
            </div>
            <input
              type="email"
              value={localSettings.reminder_email}
              onChange={(e) => setLocalSettings({ ...localSettings, reminder_email: e.target.value })}
              placeholder="your@email.com"
              className="w-full bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 text-emerald-900 focus:outline-none focus:border-emerald-400 transition-colors"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          className="w-full bg-emerald-900 text-white font-bold py-4 rounded-3xl hover:bg-emerald-800 transition-all shadow-lg"
        >
          Сохранить настройки
        </button>
      </div>

      <div className="bg-emerald-900 text-white rounded-[40px] p-8 shadow-lg space-y-4">
        <div className="flex items-center gap-3">
          <CalendarIcon size={20} className="text-emerald-400" />
          <h3 className="text-xl font-serif font-medium">Календарь — лучший способ</h3>
        </div>
        <p className="text-emerald-100/70 text-sm leading-relaxed">
          Если вы хотите получать напоминания на телефон гарантированно, используйте кнопку 
          <span className="text-emerald-400 font-bold"> «Напомнить мне»</span> на карточке следующего дня. 
          Это добавит событие в ваш календарь Google или Apple с уведомлением.
        </p>
      </div>
    </motion.div>
  );
};

const BreathingTimer = () => {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale' | 'ready'>('ready');
  const [technique, setTechnique] = useState<'4-7-8' | 'simple' | 'belly'>('4-7-8');

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isActive) {
      const runCycle = () => {
        if (technique === '4-7-8') {
          setPhase('inhale');
          timer = setTimeout(() => {
            setPhase('hold');
            timer = setTimeout(() => {
              setPhase('exhale');
              timer = setTimeout(runCycle, 8000);
            }, 7000);
          }, 4000);
        } else if (technique === 'simple') {
          setPhase('inhale');
          timer = setTimeout(() => {
            setPhase('exhale');
            timer = setTimeout(runCycle, 4000);
          }, 4000);
        } else {
          setPhase('inhale');
          timer = setTimeout(() => {
            setPhase('exhale');
            timer = setTimeout(runCycle, 3000);
          }, 3000);
        }
      };
      runCycle();
    } else {
      setPhase('ready');
    }
    return () => clearTimeout(timer);
  }, [isActive, technique]);

  const getPhaseText = () => {
    switch (phase) {
      case 'inhale': return 'Вдох...';
      case 'hold': return 'Задержка...';
      case 'exhale': return 'Выдох...';
      default: return 'Начать практику';
    }
  };

  return (
    <div className="bg-emerald-50 rounded-[40px] p-8 border border-emerald-100 text-center space-y-6 my-8">
      <div className="flex items-center justify-center gap-2 text-emerald-800 mb-4">
        <Wind size={24} className="animate-pulse" />
        <h3 className="text-xl font-serif font-medium">Таймер дыхания</h3>
      </div>

      <div className="flex justify-center gap-2 mb-8">
        {(['4-7-8', 'simple', 'belly'] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTechnique(t); setIsActive(false); }}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
              technique === t ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-100'
            }`}
          >
            {t === '4-7-8' ? '4-7-8' : t === 'simple' ? '5 циклов' : 'Животом'}
          </button>
        ))}
      </div>

      <div className="relative flex items-center justify-center h-64">
        <motion.div
          animate={{
            scale: phase === 'inhale' ? 1.5 : phase === 'hold' ? 1.5 : 1,
            opacity: phase === 'ready' ? 0.3 : 1
          }}
          transition={{
            duration: phase === 'inhale' ? (technique === '4-7-8' ? 4 : technique === 'simple' ? 4 : 3) : 
                      phase === 'exhale' ? (technique === '4-7-8' ? 8 : technique === 'simple' ? 4 : 3) : 0,
            ease: "easeInOut"
          }}
          className="w-32 h-32 bg-emerald-400 rounded-full blur-2xl absolute"
        />
        <motion.div
          animate={{
            scale: phase === 'inhale' ? 1.5 : phase === 'hold' ? 1.5 : 1,
          }}
          transition={{
            duration: phase === 'inhale' ? (technique === '4-7-8' ? 4 : technique === 'simple' ? 4 : 3) : 
                      phase === 'exhale' ? (technique === '4-7-8' ? 8 : technique === 'simple' ? 4 : 3) : 0,
            ease: "easeInOut"
          }}
          className="w-32 h-32 border-4 border-emerald-500 rounded-full flex items-center justify-center z-10 bg-white/50 backdrop-blur-sm"
        >
          <span className="text-emerald-900 font-serif italic text-lg">{getPhaseText()}</span>
        </motion.div>
      </div>

      <button
        onClick={() => setIsActive(!isActive)}
        className={`w-full py-4 rounded-3xl font-bold transition-all flex items-center justify-center gap-2 ${
          isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 text-white shadow-lg'
        }`}
      >
        {isActive ? <X size={20} /> : <Play size={20} />}
        {isActive ? 'Остановить' : 'Начать практику'}
      </button>
      
      <p className="text-xs text-emerald-800/40 font-serif italic">
        {technique === '4-7-8' ? 'Вдох 4с, задержка 7с, выдох 8с' : 
         technique === 'simple' ? 'Равномерный вдох и выдох по 4с' : 
         'Быстрый ритм по 3с для активации'}
      </p>
    </div>
  );
};

const CheckoutForm = ({ email, onSuccess, onCancel }: { email: string, onSuccess: (token: string) => void, onCancel: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message || 'Ошибка при отправке формы');
      setProcessing(false);
      return;
    }

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (confirmError) {
      setError(confirmError.message || 'Ошибка при оплате');
      setProcessing(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      // Poll for access token (webhook creates it)
      let attempts = 0;
      const poll = async () => {
        attempts++;
        try {
          const res = await fetch(`/api/payment/status?email=${encodeURIComponent(email || '')}`);
          const data = await res.json();
          if (data.hasPaid && data.accessToken) {
            onSuccess(data.accessToken);
            return;
          }
        } catch {}
        if (attempts < 10) {
          setTimeout(poll, 1000);
        } else {
          setError('Оплата прошла, но токен не получен. Попробуйте обновить страницу.');
          setProcessing(false);
        }
      };
      poll();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 rounded-2xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-colors"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 py-3 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? 'Обработка...' : 'Оплатить'}
        </button>
      </div>
    </form>
  );
};

const PaymentModal = ({ onSuccess, onClose }: { onSuccess: (token: string) => void, onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailSubmit = async () => {
    if (!email) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/payment/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (data.alreadyPaid) {
        onSuccess(data.accessToken);
        return;
      }

      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
      } else {
        setError('Не удалось создать платёж');
      }
    } catch {
      setError('Ошибка соединения');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl my-auto"
      >
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="text-emerald-600" size={28} />
          </div>
          <h2 className="text-2xl font-serif text-emerald-900">Разблокируй полный курс</h2>
          <p className="text-emerald-800/60 mt-2 text-sm">14 дней практик, заданий и материалов для управления тревогой</p>
        </div>

        <div className="space-y-3 mb-6 text-sm text-emerald-800/70">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Все 14 дней курса с научными техниками</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Практические задания и трекер прогресса</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span>Бессрочный доступ после оплаты</span>
          </div>
        </div>

        {!clientSecret ? (
          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ваш email"
              className="w-full px-4 py-3 rounded-2xl border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-emerald-900"
              onKeyDown={(e) => e.key === 'Enter' && handleEmailSubmit()}
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-2xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleEmailSubmit}
                disabled={!email || loading}
                className="flex-1 py-3 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Загрузка...' : 'Продолжить'}
              </button>
            </div>
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              email={email}
              onSuccess={onSuccess}
              onCancel={() => { setClientSecret(null); setError(null); }}
            />
          </Elements>
        )}
      </motion.div>
    </motion.div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'modules' | 'calendar' | 'admin' | 'settings'>('modules');
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);
  const [streak, setStreak] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState({
    reminder_time: '09:00',
    reminder_email: '',
    notifications_enabled: '0'
  });
  const [hasPaid, setHasPaid] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingModuleId, setPendingModuleId] = useState<number | null>(null);

  useEffect(() => {
    fetchModules();
    fetchStreak();
    fetchSettings();
    // Check local storage for admin status
    const savedAdmin = localStorage.getItem('isAdmin') === 'true';
    if (savedAdmin) {
      setIsAdmin(true);
    } else {
      // Check URL for admin trigger: ?admin=1
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1') {
        handleAdminLogin();
      }
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      setAccessToken(token);
      fetch(`/api/payment/status?token=${token}`)
        .then(res => res.json())
        .then(data => {
          if (data.hasPaid) {
            setHasPaid(true);
          } else {
            localStorage.removeItem('accessToken');
            setAccessToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('accessToken');
          setAccessToken(null);
        });
    }
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data) setSettings(prev => ({ ...prev, ...data }));
    } catch (err) {
      console.error(err);
    }
  };

  const updateSettings = async (newSettings: Partial<typeof settings>) => {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      setSettings(prev => ({ ...prev, ...newSettings }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminLogin = async () => {
    const password = prompt('Введите пароль администратора:');
    if (!password) return;

    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAdmin(true);
        localStorage.setItem('isAdmin', 'true');
        alert('Доступ администратора разрешен');
      } else {
        alert('Неверный пароль');
      }
    } catch (err) {
      console.error(err);
      alert('Ошибка при проверке пароля');
    }
  };

  const getAuthHeaders = (): Record<string, string> => {
    const token = accessToken || localStorage.getItem('accessToken');
    if (token) return { 'Authorization': `Bearer ${token}` };
    return {};
  };

  const handlePaymentSuccess = (token: string) => {
    localStorage.setItem('accessToken', token);
    setAccessToken(token);
    setHasPaid(true);
    setShowPaymentModal(false);
    if (pendingModuleId) {
      fetchModuleDetail(pendingModuleId);
      setPendingModuleId(null);
    }
  };

  const fetchStreak = async () => {
    try {
      const res = await fetch('/api/streak');
      const data = await res.json();
      setStreak(data.currentStreak);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchModules = async () => {
    try {
      const res = await fetch('/api/modules');
      const data = await res.json();
      setModules(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchModuleDetail = async (id: number) => {
    try {
      const res = await fetch(`/api/modules/${id}`, {
        headers: getAuthHeaders(),
      });
      if (res.status === 403) {
        const data = await res.json();
        if (data.error === 'payment_required') {
          setPendingModuleId(id);
          setShowPaymentModal(true);
          return;
        }
      }
      const data = await res.json();
      setSelectedModule(data);
      setActiveTab('modules');
    } catch (err) {
      console.error(err);
    }
  };

  const isLocked = (mod: Module) => {
    if (isAdmin) return false;
    if (mod.day_number === 1) return false;
    // Paywall: days 2+ require payment
    if (!hasPaid) return true;
    const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
    if (!prevMod) return true;

    const basicLock = prevMod.is_completed === 0 || (prevMod.content_count || 0) === 0;
    if (basicLock) return true;

    // Day 15 & 16 (Gifts/Affirmations) are unlocked immediately after Day 14 is completed
    if ([15, 16].includes(mod.day_number)) return false;

    if (prevMod.completed_at) {
      const completedTime = new Date(prevMod.completed_at).getTime();
      const now = Date.now();
      const diff = now - completedTime;
      const hours24 = 24 * 60 * 60 * 1000;
      if (diff < hours24) return true;
    }

    return false;
  };

  const getLockMessage = (mod: Module) => {
    if (isAdmin) return null;
    if (mod.day_number === 1) return null;
    // Paywall message
    if (!hasPaid) return "Разблокируйте полный курс";
    const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
    if (!prevMod) return "Предыдущий день не найден";

    if (prevMod.is_completed === 0 || (prevMod.content_count || 0) === 0) {
      return "Выполните задание предыдущего дня";
    }

    // No lock message for Day 15 & 16 if Day 14 is done
    if ([15, 16].includes(mod.day_number)) return null;

    if (prevMod.completed_at) {
      const completedTime = new Date(prevMod.completed_at).getTime();
      const now = Date.now();
      const diff = now - completedTime;
      const hours24 = 24 * 60 * 60 * 1000;
      if (diff < hours24) {
        const remaining = hours24 - diff;
        const hours = Math.floor(remaining / (60 * 60 * 1000));
        const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
        return `Доступно через ${hours}ч ${minutes}м`;
      }
    }
    return null;
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f5f0]">
      <div className="animate-pulse text-emerald-800 font-serif italic">Загрузка курса...</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f5f0] pb-24 sm:pt-20">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} isAdmin={isAdmin} />
      
      {showCertificate && <Certificate onClose={() => setShowCertificate(false)} />}

      <AnimatePresence>
        {showPaymentModal && (
          <PaymentModal
            onSuccess={handlePaymentSuccess}
            onClose={() => { setShowPaymentModal(false); setPendingModuleId(null); }}
          />
        )}
      </AnimatePresence>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {selectedModule ? (
            <ModuleDetail 
              module={selectedModule} 
              onBack={() => {
                setSelectedModule(null);
                fetchModules();
                fetchStreak();
              }} 
              onRefresh={() => {
                fetchModuleDetail(selectedModule.id);
                fetchStreak();
              }}
            />
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {activeTab === 'modules' && (
                <div className="space-y-6">
                  <header className="mb-8 flex justify-between items-start">
                    <div>
                      <h1 className="text-4xl font-serif font-light text-emerald-900 leading-tight">
                        Справляемся <br />
                        <span className="italic text-emerald-600">с тревогой</span>
                      </h1>
                      <p className="text-emerald-800/60 mt-2 font-serif italic">14-дневное путешествие к внутреннему покою</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setActiveTab('settings')}
                          className="w-10 h-10 rounded-full bg-white shadow-sm border border-emerald-100 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-colors"
                        >
                          <Bell size={18} />
                        </button>
                        <StreakBadge streak={streak} />
                      </div>
                    </div>
                  </header>

                  <ProgressBar modules={modules} onShowCertificate={() => setShowCertificate(true)} />
                  <MoodTracker onMoodSubmit={fetchStreak} />
                  
                  <div className="space-y-8">
                    <div className="grid gap-4">
                      {modules.filter(m => m.day_number <= 14).sort((a, b) => a.day_number - b.day_number).map((mod) => {
                        const locked = isLocked(mod);
                        return (
                          <button
                            key={mod.id}
                            onClick={() => {
                              if (!locked) {
                                fetchModuleDetail(mod.id);
                              } else if (!hasPaid && mod.day_number > 1) {
                                setPendingModuleId(mod.id);
                                setShowPaymentModal(true);
                              }
                            }}
                            className={`group p-6 rounded-[32px] shadow-sm border flex items-center justify-between text-left transition-all ${
                              locked
                                ? 'bg-emerald-50/50 border-emerald-100/30 opacity-60 cursor-not-allowed'
                                : 'bg-white border-emerald-100/50 shadow-sm hover:shadow-md hover:scale-[1.01]'
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              {locked ? (
                                <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-400 shrink-0">
                                  <Lock size={12} />
                                </div>
                              ) : mod.is_completed === 1 && (
                                <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
                                  <CheckCircle2 size={14} />
                                </div>
                              )}
                              <div>
                                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1 block">День {mod.day_number}</span>
                                <h3 className={`text-xl font-serif ${locked ? 'text-emerald-900/40' : 'text-emerald-900'}`}>{mod.title}</h3>
                                {locked && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <p className="text-[10px] text-emerald-800/40">{getLockMessage(mod)}</p>
                                    {getLockMessage(mod)?.includes('Доступно через') && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
                                          if (prevMod?.completed_at) {
                                            const unlockDate = new Date(new Date(prevMod.completed_at).getTime() + 24 * 60 * 60 * 1000);
                                            const title = `Курс "Справляемся с тревогой": День ${mod.day_number}`;
                                            const details = `Пора открыть новый день курса! ${mod.title}`;
                                            const start = unlockDate.toISOString().replace(/-|:|\.\d+/g, "");
                                            const end = new Date(unlockDate.getTime() + 30 * 60 * 1000).toISOString().replace(/-|:|\.\d+/g, "");
                                            const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${start}/${end}&details=${encodeURIComponent(details)}`;
                                            window.open(url, '_blank');
                                          }
                                        }}
                                        className="flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold hover:bg-emerald-100 transition-colors"
                                      >
                                        <CalendarIcon size={10} />
                                        Напомнить мне
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                              locked ? 'bg-emerald-50 text-emerald-200' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                            }`}>
                              {locked ? <Lock size={16} /> : <ChevronRight size={20} />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-bold text-emerald-800/40 uppercase tracking-widest px-2">Бонусы и подарки</h3>
                      <div className="grid gap-4">
                        {modules.filter(m => m.day_number > 14).sort((a, b) => a.day_number - b.day_number).map((mod) => {
                          const locked = isLocked(mod);
                          return (
                            <button
                              key={mod.id}
                              onClick={() => {
                                if (!locked) {
                                  fetchModuleDetail(mod.id);
                                } else if (!hasPaid && mod.day_number > 1) {
                                  setPendingModuleId(mod.id);
                                  setShowPaymentModal(true);
                                }
                              }}
                              className={`group p-6 rounded-[32px] shadow-sm border flex items-center justify-between text-left transition-all ${
                                locked
                                  ? 'bg-emerald-50/50 border-emerald-100/30 opacity-60 cursor-not-allowed'
                                  : 'bg-white border-emerald-100/50 shadow-sm hover:shadow-md hover:scale-[1.01]'
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                                    locked ? 'bg-emerald-50 text-emerald-200' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100'
                                  }`}>
                                    {locked ? <Lock size={20} /> : (mod.day_number === 15 ? <Gift size={20} /> : <Sparkles size={20} />)}
                                  </div>
                                  {mod.is_completed === 1 && (
                                    <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white">
                                      <CheckCircle2 size={10} />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1 block">Бонус</span>
                                  <h3 className={`text-xl font-serif ${locked ? 'text-emerald-900/40' : 'text-emerald-900'}`}>{mod.title}</h3>
                                  {locked && (
                                    <p className="text-[10px] text-emerald-800/40 mt-1">{getLockMessage(mod)}</p>
                                  )}
                                </div>
                              </div>
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                                locked ? 'bg-emerald-50 text-emerald-200' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                              }`}>
                                {locked ? <Lock size={16} /> : <ChevronRight size={20} />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <SettingsView settings={settings} onUpdate={updateSettings} />
              )}
              {activeTab === 'calendar' && <CalendarView modules={modules} onSelectModule={fetchModuleDetail} isAdmin={isAdmin} />}
              {activeTab === 'admin' && <AdminPanel modules={modules} onRefresh={fetchModules} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

const ModuleDetail = ({ module, onBack, onRefresh }: { module: Module, onBack: () => void, onRefresh: () => void }) => {
  const [uploading, setUploading] = useState(false);
  const [textInput, setTextInput] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', e.target.files[0]);
    formData.append('type', 'file');

    try {
      await fetch(`/api/modules/${module.id}/content`, {
        method: 'POST',
        body: formData,
      });
      if (module.is_completed === 1) {
        onBack();
      } else {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleTextSubmit = async () => {
    if (!textInput.trim()) return;
    
    setUploading(true);
    try {
      await fetch(`/api/modules/${module.id}/content`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textInput, type: 'text' }),
      });
      setTextInput('');
      if (module.is_completed === 1) {
        onBack();
      } else {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const toggleComplete = async () => {
    const isMarkingComplete = module.is_completed === 0;
    try {
      await fetch(`/api/modules/${module.id}/toggle-complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: isMarkingComplete }),
      });
      
      const hasContent = (module.userContent && module.userContent.length > 0) || (module.content_count && module.content_count > 0);
      
      if (isMarkingComplete && hasContent) {
        onBack();
      } else {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="flex items-center gap-2 text-emerald-600 font-medium">
          <ArrowLeft size={18} />
          <span>Назад к списку</span>
        </button>
      </div>

      <div className="bg-white rounded-[40px] p-8 shadow-sm border border-emerald-100/50">
        <span className="text-xs font-bold text-emerald-600 uppercase tracking-[0.2em] mb-2 block">День {module.day_number}</span>
        <h2 className="text-3xl font-serif text-emerald-900 mb-6">{module.title}</h2>
        
        <div className="prose prose-emerald max-w-none mb-10 text-emerald-900/80 leading-relaxed font-serif">
          <MarkdownRenderer content={module.content} />
        </div>

        {module.telegraph_url && (
          <a 
            href={module.telegraph_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium hover:bg-emerald-100 transition-colors"
          >
            Читать полную версию в Telegraph
            <ChevronRight size={16} />
          </a>
        )}
      </div>

      {module.day_number === 1 && <BreathingTimer />}

      {!([15, 16].includes(Number(module.day_number))) && (
        <div className="bg-emerald-900 text-white rounded-[40px] p-8 shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-emerald-400/20 flex items-center justify-center">
              <CheckCircle2 size={18} className="text-emerald-400" />
            </div>
            <h3 className="text-xl font-serif font-medium">Задание дня</h3>
          </div>
          <p className="text-emerald-100/80 mb-8 leading-relaxed">{module.task}</p>

          <div className="space-y-4">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ваш ответ или заметки..."
              className="w-full bg-white/10 border border-white/20 rounded-2xl p-4 text-white placeholder:text-white/40 focus:outline-none focus:border-emerald-400 transition-colors min-h-[100px]"
            />
            <div className="flex gap-2">
              <button 
                onClick={handleTextSubmit}
                disabled={uploading || !textInput.trim()}
                className="flex-1 bg-emerald-400 text-emerald-950 font-bold py-3 rounded-full hover:bg-emerald-300 transition-colors disabled:opacity-50"
              >
                Отправить текст
              </button>
              <label className="flex items-center justify-center w-14 h-14 bg-white/10 border border-white/20 rounded-full cursor-pointer hover:bg-white/20 transition-colors">
                <Upload size={20} />
                <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-white/10">
            <button 
              onClick={toggleComplete}
              className={`w-full flex items-center justify-center gap-3 py-4 rounded-3xl text-sm font-bold transition-all shadow-lg ${
                module.is_completed === 1 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-white text-emerald-900 hover:bg-emerald-50'
              }`}
            >
              <CheckCircle2 size={20} />
              <span>{module.is_completed === 1 ? 'Задание выполнено' : 'Я выполнил(а) задание этого дня'}</span>
            </button>
          </div>
        </div>
      )}

      {module.userContent && module.userContent.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-emerald-900/40 uppercase tracking-widest px-4">Ваши материалы</h4>
          <div className="grid gap-3">
            {module.userContent.map((item) => (
              <div key={item.id} className="bg-white p-4 rounded-3xl border border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-3 overflow-hidden">
                  {item.type === 'file' ? (
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                      <FileText size={20} />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                      <Plus size={20} />
                    </div>
                  )}
                  <div className="overflow-hidden">
                    <p className="text-sm font-medium text-emerald-900 truncate">
                      {item.type === 'file' ? item.file_name : item.content}
                    </p>
                    <p className="text-[10px] text-emerald-800/40 uppercase tracking-wider">
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {item.type === 'file' && (
                  <a 
                    href={item.file_path} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-emerald-600 hover:underline px-3"
                  >
                    Открыть
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

const CalendarView = ({ modules, onSelectModule, isAdmin }: { modules: Module[], onSelectModule: (id: number) => void, isAdmin: boolean }) => {
  const isLocked = (mod: Module) => {
    if (isAdmin) return false;
    if (mod.day_number === 1) return false;
    const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
    if (!prevMod) return true;
    
    const basicLock = prevMod.is_completed === 0 || (prevMod.content_count || 0) === 0;
    if (basicLock) return true;

    // Day 15 & 16 (Gifts/Affirmations) are unlocked immediately after Day 14 is completed
    if ([15, 16].includes(mod.day_number)) return false;

    if (prevMod.completed_at) {
      const completedTime = new Date(prevMod.completed_at).getTime();
      const now = Date.now();
      const diff = now - completedTime;
      const hours24 = 24 * 60 * 60 * 1000;
      if (diff < hours24) return true;
    }

    return false;
  };

  const getLockMessage = (mod: Module) => {
    if (isAdmin) return null;
    if (mod.day_number === 1) return null;
    const prevMod = modules.find(m => m.day_number === mod.day_number - 1);
    if (!prevMod) return "Предыдущий день не найден";
    
    if (prevMod.is_completed === 0 || (prevMod.content_count || 0) === 0) {
      return "Выполните задание предыдущего дня";
    }

    // No lock message for Day 15 & 16 if Day 14 is done
    if ([15, 16].includes(mod.day_number)) return null;

    if (prevMod.completed_at) {
      const completedTime = new Date(prevMod.completed_at).getTime();
      const now = Date.now();
      const diff = now - completedTime;
      const hours24 = 24 * 60 * 60 * 1000;
      if (diff < hours24) {
        const remaining = hours24 - diff;
        const hours = Math.floor(remaining / (60 * 60 * 1000));
        const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
        return `Доступно через ${hours}ч ${minutes}м`;
      }
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <header className="mb-8">
        <h2 className="text-4xl font-serif font-light text-emerald-900">Календарь <span className="italic">практик</span></h2>
      </header>

      <div className="grid grid-cols-7 gap-2">
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
          <div key={day} className="text-center text-[10px] font-bold text-emerald-800/40 uppercase py-2">{day}</div>
        ))}
        {Array.from({ length: 14 }).map((_, i) => {
          const mod = modules.find(m => m.day_number === i + 1);
          const locked = mod ? isLocked(mod) : true;
          const lockMessage = mod ? getLockMessage(mod) : null;
          return (
            <button
              key={i}
              title={lockMessage || undefined}
              onClick={() => mod && !locked && onSelectModule(mod.id)}
              className={`aspect-square rounded-2xl flex flex-col items-center justify-center transition-all relative ${
                mod 
                  ? locked 
                    ? 'bg-emerald-50/50 border border-emerald-100/30 opacity-60 cursor-not-allowed'
                    : 'bg-white border border-emerald-100 shadow-sm hover:scale-105 hover:shadow-md' 
                  : 'bg-emerald-100/20 text-emerald-800/20'
              }`}
            >
              <span className="text-xs font-bold">{i + 1}</span>
              {mod && locked && (
                <div className="absolute top-1 right-1 text-emerald-300">
                  <Lock size={8} />
                </div>
              )}
              {mod && !locked && mod.is_completed === 1 && (
                <div className="absolute top-1 right-1 text-emerald-500">
                  <CheckCircle2 size={10} />
                </div>
              )}
              {mod && <div className={`w-1 h-1 rounded-full mt-1 ${locked ? 'bg-emerald-200' : 'bg-emerald-400'}`} />}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-bold text-emerald-800/40 uppercase tracking-widest px-2">Бонусы и подарки</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {modules.filter(m => m.day_number > 14).sort((a, b) => a.day_number - b.day_number).map((mod) => {
            const locked = isLocked(mod);
            return (
              <button
                key={mod.id}
                onClick={() => !locked && onSelectModule(mod.id)}
                className={`p-4 rounded-3xl shadow-sm transition-all flex items-center gap-4 text-left group relative border ${
                  locked 
                    ? 'bg-emerald-50/50 border-emerald-100/30 opacity-60 cursor-not-allowed'
                    : 'bg-white border-emerald-100 hover:shadow-md'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                  locked ? 'bg-emerald-50 text-emerald-200' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100'
                }`}>
                  {locked ? <Lock size={20} /> : (mod.day_number === 15 ? <Gift size={20} /> : <Sparkles size={20} />)}
                </div>
                <div>
                  <div className="text-[10px] font-bold text-emerald-800/40 uppercase tracking-wider">Бонус</div>
                  <div className={`text-sm font-serif ${locked ? 'text-emerald-900/40' : 'text-emerald-900'}`}>{mod.title}</div>
                </div>
                {mod.is_completed === 1 && (
                  <div className="absolute top-4 right-4 text-emerald-500">
                    <CheckCircle2 size={16} />
                  </div>
                )}
                {locked && (
                  <div className="absolute top-4 right-4 text-emerald-200">
                    <Lock size={16} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-[40px] p-8 shadow-sm border border-emerald-100/50">
        <h3 className="text-xl font-serif text-emerald-900 mb-4">Сегодняшний фокус</h3>
        <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100">
          <p className="text-emerald-800 font-serif italic text-lg leading-relaxed">
            "Помните, что каждый вдох — это возможность начать заново. Не стремитесь к совершенству, стремитесь к присутствию."
          </p>
        </div>
      </div>
    </div>
  );
};

const AdminPanel = ({ modules, onRefresh }: { modules: Module[], onRefresh: () => void }) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ title: '', content: '', task: '', telegraph_url: '' });
  const [uploading, setUploading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const startEditing = (mod: Module) => {
    setEditingId(mod.id);
    setEditForm({ 
      title: mod.title, 
      content: mod.content, 
      task: mod.task, 
      telegraph_url: mod.telegraph_url || '' 
    });
    setSaveStatus('idle');
  };

  const handleSave = async () => {
    if (!editingId) return;
    setSaveStatus('saving');
    try {
      const res = await fetch(`/api/modules/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      
      if (res.ok) {
        setSaveStatus('success');
        setTimeout(() => {
          setEditingId(null);
          setSaveStatus('idle');
          onRefresh();
        }, 1000);
      } else {
        setSaveStatus('error');
      }
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    }
  };

  const insertAtCursor = (text: string) => {
    const textarea = document.getElementById('admin-content-editor') as HTMLTextAreaElement;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = editForm.content;
    const newText = currentText.substring(0, start) + text + currentText.substring(end);
    
    setEditForm({ ...editForm, content: newText });
    
    // Reset focus and selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + text.length, start + text.length);
    }, 0);
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', e.target.files[0]);

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      
      if (data.type.startsWith('image/')) {
        insertAtCursor(`\n![${data.name}](${data.url})\n`);
      } else if (data.type.startsWith('video/')) {
        insertAtCursor(`\n<video src="${data.url}" controls></video>\n`);
      } else {
        insertAtCursor(`\n[${data.name}](${data.url})\n`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="mb-8">
        <h2 className="text-4xl font-serif font-light text-emerald-900">Управление <span className="italic">контентом</span></h2>
      </header>

      <div className="space-y-4">
        {modules.map(mod => (
          <div key={mod.id} className="bg-white rounded-3xl p-6 shadow-sm border border-emerald-100">
            {editingId === mod.id ? (
              <div className="space-y-4">
                <input
                  value={editForm.title}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full p-3 border border-emerald-100 rounded-xl focus:outline-none focus:border-emerald-400 font-serif text-xl"
                  placeholder="Заголовок"
                />
                
                <div className="border border-emerald-100 rounded-xl overflow-hidden">
                  <div className="bg-emerald-50 p-2 border-b border-emerald-100 flex flex-wrap gap-1">
                    <button onClick={() => insertAtCursor('### ')} className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700">H3</button>
                    <button onClick={() => insertAtCursor('**')} className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700">B</button>
                    <button onClick={() => insertAtCursor('_')} className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700">I</button>
                    <button onClick={() => insertAtCursor('\n- ')} className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700">List</button>
                    <div className="w-px h-4 bg-emerald-200 mx-1 self-center" />
                    <label className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700 cursor-pointer flex items-center gap-1">
                      <ImageIcon size={14} />
                      <span>Медиа</span>
                      <input type="file" className="hidden" onChange={handleMediaUpload} disabled={uploading} />
                    </label>
                    <button onClick={() => insertAtCursor('\n<iframe src="YOUTUBE_URL" frameborder="0" allowfullscreen></iframe>\n')} className="p-2 hover:bg-emerald-100 rounded text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <span>YouTube</span>
                    </button>
                  </div>
                  <textarea
                    id="admin-content-editor"
                    value={editForm.content}
                    onChange={e => setEditForm({ ...editForm, content: e.target.value })}
                    className="w-full p-4 focus:outline-none min-h-[300px] font-serif leading-relaxed"
                    placeholder="Контент (Markdown)"
                  />
                </div>

                <textarea
                  value={editForm.task}
                  onChange={e => setEditForm({ ...editForm, task: e.target.value })}
                  className="w-full p-3 border border-emerald-100 rounded-xl focus:outline-none focus:border-emerald-400"
                  placeholder="Задание"
                />

                <input
                  value={editForm.telegraph_url}
                  onChange={e => setEditForm({ ...editForm, telegraph_url: e.target.value })}
                  className="w-full p-3 border border-emerald-100 rounded-xl focus:outline-none focus:border-emerald-400 text-xs text-emerald-600"
                  placeholder="Ссылка на Telegraph"
                />

                <div className="flex gap-2">
                  <button 
                    onClick={handleSave} 
                    disabled={saveStatus === 'saving' || saveStatus === 'success'}
                    className={`flex-1 py-3 rounded-full font-bold transition-all flex items-center justify-center gap-2 ${
                      saveStatus === 'success' ? 'bg-emerald-500 text-white' : 
                      saveStatus === 'error' ? 'bg-red-500 text-white' :
                      'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {saveStatus === 'saving' ? 'Сохранение...' : 
                     saveStatus === 'success' ? <><CheckCircle2 size={18} /> Сохранено!</> : 
                     saveStatus === 'error' ? 'Ошибка!' : 'Сохранить'}
                  </button>
                  <button onClick={() => setEditingId(null)} className="px-6 bg-gray-100 text-gray-600 py-3 rounded-full font-bold">Отмена</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">День {mod.day_number}</span>
                  <h3 className="text-lg font-serif text-emerald-900">{mod.title}</h3>
                </div>
                <button 
                  onClick={() => startEditing(mod)}
                  className="p-3 text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors"
                >
                  <Settings size={20} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
