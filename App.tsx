
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import ChessBoard, { PIECE_STYLES, PIECE_MAP } from './components/ChessBoard';
import { 
  View, Settings, UserProgress, 
  TrainingScenario, ThinkingChallenge, Difficulty, BoardTheme, PieceStyle 
} from './types';
import { getDailyTraining, getThinkingChallenge, evaluatePosition } from './services/geminiService';

const App: React.FC = () => {
  const [view, setView] = useState<View>('home');
  const [settings, setSettings] = useState<Settings>({
    difficulty: 'مبتدئ',
    darkMode: false,
    boardTheme: 'Classic',
    pieceStyle: 'Standard'
  });
  const [progress, setProgress] = useState<UserProgress>({
    exercisesCompleted: 0,
    totalErrorsLearned: 0,
    streakDays: 1,
    lastPlayedDate: null
  });

  useEffect(() => {
    const saved = localStorage.getItem('chess_coach_progress');
    if (saved) setProgress(JSON.parse(saved));
    const savedSettings = localStorage.getItem('chess_coach_settings');
    if (savedSettings) setSettings(JSON.parse(savedSettings));
  }, []);

  useEffect(() => {
    localStorage.setItem('chess_coach_progress', JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem('chess_coach_settings', JSON.stringify(settings));
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  const renderHome = () => (
    <div className="grid grid-cols-2 gap-4">
      <MenuButton title="🧠 تدريب يومي" color="bg-blue-600" onClick={() => setView('daily')} />
      <MenuButton title="❌ أخطاء شائعة" color="bg-red-600" onClick={() => setView('mistakes')} />
      <MenuButton title="🧩 تحدي تفكير" color="bg-purple-600" onClick={() => setView('thinking')} />
      <MenuButton title="📊 تقييم موقف" color="bg-green-600" onClick={() => setView('evaluation')} />
      <MenuButton title="📈 تقدمي" color="bg-amber-600" onClick={() => setView('progress')} />
      <MenuButton title="⚙️ الإعدادات" color="bg-gray-600 dark:bg-slate-700" onClick={() => setView('settings')} />
    </div>
  );

  if (view === 'daily') return <DailyTrainingView onBack={() => setView('home')} settings={settings} onComplete={() => setProgress(p => ({ ...p, exercisesCompleted: p.exercisesCompleted + 1 }))} />;
  if (view === 'mistakes') return <MistakesView onBack={() => setView('home')} settings={settings} onLearn={() => setProgress(p => ({ ...p, totalErrorsLearned: p.totalErrorsLearned + 1 }))} />;
  if (view === 'thinking') return <ThinkingView onBack={() => setView('home')} settings={settings} onComplete={() => setProgress(p => ({ ...p, exercisesCompleted: p.exercisesCompleted + 1 }))} />;
  if (view === 'evaluation') return <EvaluationView onBack={() => setView('home')} settings={settings} />;
  if (view === 'progress') return <ProgressView onBack={() => setView('home')} progress={progress} />;
  if (view === 'settings') return <SettingsView onBack={() => setView('home')} settings={settings} setSettings={setSettings} onReset={() => setProgress({ exercisesCompleted: 0, totalErrorsLearned: 0, streakDays: 0, lastPlayedDate: null })} />;

  return (
    <Layout title="مدرب الشطرنج الذكي">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-700 dark:text-slate-200">مرحباً بك، أيها البطل!</h2>
        <p className="text-gray-500 dark:text-slate-400">اختر مسار تدريبك اليوم لتطوير عقلك</p>
      </div>
      {renderHome()}
    </Layout>
  );
};

const MenuButton = ({ title, color, onClick }: { title: string, color: string, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`${color} text-white p-6 rounded-2xl shadow-lg transform active:scale-95 transition-all text-lg font-bold flex flex-col items-center gap-2 hover:brightness-110`}
  >
    {title}
  </button>
);

const DailyTrainingView = ({ onBack, settings, onComplete }: { onBack: () => void, settings: Settings, onComplete: () => void }) => {
  const [data, setData] = useState<TrainingScenario | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchNew = () => {
    setLoading(true);
    setSelected(null);
    getDailyTraining(settings.difficulty).then(d => {
      setData(d);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchNew();
  }, [settings.difficulty]);

  if (loading) return <Layout title="تدريب يومي" onBack={onBack}><div className="text-center py-20 dark:text-slate-400 animate-pulse text-lg">الذكاء الاصطناعي يحلل آلاف الاحتمالات... 🧠</div></Layout>;

  return (
    <Layout title="تدريب يومي" onBack={onBack}>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md space-y-4">
        <ChessBoard fen={data?.fen || ""} theme={settings.boardTheme} style={settings.pieceStyle} />
        <h3 className="text-xl font-bold text-center mt-4 dark:text-white leading-relaxed">{data?.question}</h3>
        <div className="grid gap-2">
          {data?.options.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSelected(idx);
                if (opt.isCorrect) onComplete();
              }}
              disabled={selected !== null}
              className={`p-3 text-right rounded-lg border-2 transition-colors ${
                selected === idx 
                  ? (opt.isCorrect ? 'bg-green-100 dark:bg-green-900 border-green-500 text-green-800 dark:text-green-100' : 'bg-red-100 dark:bg-red-900 border-red-500 text-red-800 dark:text-red-100')
                  : 'bg-gray-50 dark:bg-slate-700 border-gray-100 dark:border-slate-600 hover:border-amber-300 dark:text-white'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs opacity-60">[{opt.type}]</span>
                <span className="font-semibold">{opt.text}</span>
              </div>
            </button>
          ))}
        </div>
        {selected !== null && (
          <div className={`animate-fade-in p-4 rounded-lg mt-4 ${data?.options[selected].isCorrect ? 'bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200' : 'bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200'}`}>
            <p className="font-bold mb-1">{data?.options[selected].isCorrect ? 'إجابة صحيحة!' : 'حاول مرة أخرى في المرة القادمة'}</p>
            <p className="text-sm leading-relaxed">{data?.options[selected].explanation}</p>
            <button onClick={fetchNew} className="mt-3 w-full py-2 bg-blue-600 text-white rounded-lg font-bold shadow-md hover:bg-blue-700 transition-colors">تحدي جديد 🔄</button>
          </div>
        )}
      </div>
    </Layout>
  );
};

const MistakesView = ({ onBack, onLearn, settings }: { onBack: () => void, onLearn: () => void, settings: Settings }) => {
  const [filter, setFilter] = useState<'الكل' | 'افتتاح' | 'وسط اللعب' | 'نهاية'>('الكل');
  
  const allMistakes = [
    // OPENING MISTAKES (1-20)
    { name: "تحريك نفس القطعة مرتين", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "تجنب تحريك نفس القطعة مرتين في الافتتاح لتسريع تطوير جيشك." },
    { name: "إخراج الوزير مبكراً جداً", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3", advice: "الوزير قطعة ثمينة، خروجه المبكر يجعله هدفاً للقطع الصغيرة ويؤخر تطويرك." },
    { name: "إهمال السيطرة على المركز", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/n7/4p3/4P3/7N/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "المركز (e4, d4, e5, d5) هو قلب المعركة. من يسيطر عليه يسيطر على اللعبة." },
    { name: "تأخير التبييت", cat: "افتتاح", fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", advice: "الملك في الوسط دائماً في خطر. بيت في أسرع وقت ممكن لتأمين ملكك." },
    { name: "خنق الفيلة بالبيادق", cat: "افتتاح", fen: "r1bqkbnr/pp1p1ppp/2n1p3/2p5/2P1P3/2N5/PP1P1PPP/R1BQKBNR w KQkq - 2 4", advice: "تأكد من وضع بيادقك بحيث تفتح المسارات لفيلتك بدلاً من إغلاقها." },
    { name: "نقلات بيادق غير ضرورية", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3", advice: "كل نقلة بيدق في الجناح تستهلك وقتاً ثميناً. ركز على تفعيل القطع." },
    { name: "تجاهل تهديد f7/f2", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3", advice: "مربع f7 هو الأضعف في البداية لأنه محمي فقط بالملك. انتبه جيداً للهجمات عليه." },
    { name: "الربط الذاتي (Self-Pin)", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3", advice: "لا تضع قطعك خلف بعضها بطريقة تسمح للخصم بربطها بقطع أكثر قيمة." },
    { name: "إهمال انتشار الحصان قبل الفيل", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "عادة ما يكون تطوير الحصان أولاً أفضل لأنه يتحكم في مربعات حيوية بسرعة." },
    { name: "تطوير الحصان على حافة الرقعة", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/n7/4p3/4P3/7N/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "الحصان على الحافة يفقد نصف قوته. 'الحصان على الحافة هو عار' كما يقول المثل." },
    { name: "ترك الوسط مفتوحاً أمام الهجوم", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3", advice: "فتح الوسط بدون استعداد كافٍ يعرض ملكك لهجوم سريع من قطع الخصم." },
    { name: "الانسياق وراء الكش غير المفيد", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "الكش ليس غاية في حد ذاته. إذا كان الخصم يمكنه الرد بنقلة تطويرية، فأنت الخاسر." },
    { name: "إهمال هيكل البيادق", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "خلق نقاط ضعف في هيكل البيادق مبكراً سيؤلمك في نهاية الدور." },
    { name: "التبادل المتسرع في الوسط", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "الاحتفاظ بالتوتر في الوسط غالباً ما يكون أفضل من التبادل الذي يريح الخصم." },
    { name: "تطوير الوزير لمربع غير مستقر", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR b KQkq - 3 3", advice: "تأكد أن الوزير لن يتعرض لمضايقات تجبرك على تحريكه مجدداً وتضييع الوقت." },
    { name: "إهمال سلامة الملك بعد التبييت", cat: "افتتاح", fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", advice: "لا تحرك البيادق أمام ملكك المبيت إلا للضرورة القصوى لتجنب خلق ثغرات." },
    { name: "تجاهل مبادئ التطوير", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "التطوير ليس مجرد تحريك القطع، بل وضعها في أفضل المربعات الهجومية والدفاعية." },
    { name: "الاستجابة لتهديدات وهمية", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "لا تضيع نقلات في الدفاع ضد تهديدات لا وجود لها أو يمكن تجاهلها." },
    { name: "إهمال التناغم بين القطع", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "جيشك قوي عندما تعمل قطعه معاً. لا تترك قطعة وحيدة في هجوم انتحاري." },
    { name: "تضييع الفرصة لضرب المركز", cat: "افتتاح", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", advice: "إذا منحك الخصم فرصة للسيطرة على المركز أو ضربه، فلا تتردد." },

    // MIDDLEGAME MISTAKES (21-40)
    { name: "تجاهل الربط القاتل", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الربط هو أقوى تكتيك في وسط اللعب. دائماً ابحث عنه واستغله." },
    { name: "ترك القطع معلقة (Undefended)", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "كل قطعة غير محمية هي فرصة للخصم للقيام بتكتيك مزدوج." },
    { name: "الهجوم بقطع غير كافية", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الهجوم العشوائي بقطعة أو اثنتين ينتهي دائماً بالفشل وخسارة المبادرة." },
    { name: "إهمال العمود المفتوح للرخ", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الرخاخ تتنفس من خلال الأعمدة المفتوحة. سيطر عليها لتخترق معسكر الخصم." },
    { name: "خلق بيادق مزدوجة بلا داعٍ", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "البيادق المزدوجة تضعف هيكلك الدفاعي وتقلل من مرونة جيشك." },
    { name: "تجاهل المربعات الضعيفة (Holes)", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "المربع الذي لا يمكن حمايته ببيادق هو منزل مثالي لقطع الخصم." },
    { name: "التبادل عندما تكون متأخراً", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "إذا كنت خاسراً في المادة، لا تتبادل القطع. التبادل يسهل مهمة الخصم في الفوز." },
    { name: "تجاهل سلامة الصف الأخير", cat: "وسط اللعب", fen: "6k1/5ppp/8/8/8/8/8/6K1 w - - 0 1", advice: "دائماً اترك متنفساً لملكك (Luft) لتجنب مات الصف الأخير المفاجئة." },
    { name: "إهمال القطع المحبوسة", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "القطعة التي لا تملك مربعات للحركة هي قطعة ميتة. استغل حبسها." },
    { name: "الاندفاع في الهجوم وترك الدفاع", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "أفضل دفاع هو الهجوم، ولكن الهجوم بدون حماية القاعدة هو انتحار." },
    { name: "تجاهل أهمية الفيل في الموقف المفتوح", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "في المواقف المفتوحة، الفيل يتفوق على الحصان بمدى حركته الطويل." },
    { name: "تفضيل الحصان في الموقف المغلق", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الحصان هو الملك في المواقف المزدحمة بالبيادق لأنه يقفز فوق الحواجز." },
    { name: "تجاهل تكتيك الشوكة (Fork)", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الحصان والبيادق بارعون في مهاجمة قطعتين في آن واحد. كن حذراً." },
    { name: "إهمال قوة البيدق السالك (Passed Pawn)", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "البيدق السالك هو تهديد دائم بالترقية. ادفعه بحماية أو امنع بيدق الخصم." },
    { name: "الخوف الزائد من التضحيات", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "أحياناً تكون تضحية قطعة مقابل هجوم حاسم هي الطريق الوحيد للفوز." },
    { name: "تجاهل الأنماط الهجومية المتكررة", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "تعلم أنماط المات المشهورة لتنفذها أو تكتشفها قبل أن ينفذها خصمك." },
    { name: "التركيز على جهة واحدة من الرقعة", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الشطرنج تلعب على 64 مربعاً. لا تنسى الجهة الأخرى فقد يأتي الهجوم منها." },
    { name: "تجاهل دور الملك في وسط اللعب", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الملك يحتاج للحماية، ولكن في بعض المواقف الهادئة يمكنه دعم الدفاع." },
    { name: "تبسيط الموقف عندما تكون مهاجماً", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "إذا كنت تهاجم، لا تتبادل القطع، فكل قطعة تخرج من الرقعة تضعف هجومك." },
    { name: "تجاهل ضيق الوقت وتوتر الموقف", cat: "وسط اللعب", fen: "r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 6 5", advice: "الشطرنج لعبة نفسية أيضاً. حافظ على هدوئك في المواقف المعقدة." },

    // ENDGAME MISTAKES (41-55)
    { name: "إبقاء الملك بعيداً عن المركز", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "في النهاية، الملك هو أقوى قطعة هجومية. اجعله في قلب الحدث." },
    { name: "نقلات بيادق متسرعة في النهايات", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "كل نقلة بيدق لا يمكن التراجع عنها. قد تضيع فرصة المقابلة بنقلة واحدة." },
    { name: "إهمال قاعدة المربع", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "تعلم قاعدة المربع لتعرف متى يمكن لملكك اللحاق ببيدق الخصم السالك." },
    { name: "ترك الرخ خلف البيدق السالك", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "أفضل مكان للرخ هو خلف البيدق السالك (سواء لك أو لخصمك) لزيادة فعاليته." },
    { name: "تجاهل المقابلة (Opposition)", cat: "نهاية", fen: "4k3/8/4K3/8/8/8/8/8 w - - 0 1", advice: "من يمتلك المقابلة يسيطر على المربعات الحيوية ويقود بيادقه للترقية." },
    { name: "تضييع الوقت في نهاية الملوك والبيادق", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "نهاية الدور هي سباق مع الزمن. كل نقلة ملك يجب أن تقربك من هدفك." },
    { name: "الخوف من كش الرخ المتكرر", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "تعلم كيف تستخدم ملكك للاحتماء من كش الرخاخ لتصل للترقية." },
    { name: "إهمال ترقية البيدق الخاطئ", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "أحياناً الترقية لحصان بدلاً من وزير تمنع التعادل أو تؤدي لمات فورية." },
    { name: "تجاهل حالة الاستعصاء (Stalemate)", cat: "نهاية", fen: "k7/8/1K6/8/8/8/8/8 w - - 0 1", advice: "لا تدع خصمك يهرب بالتعادل من خلال وضع ملكه في حالة استعصاء." },
    { name: "إهمال البيادق المرتبطة", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "البيدقان المرتبطان أقوى بكثير من المنفصلين لأنهما يحميان بعضهما." },
    { name: "الفشل في خلق بيدق سالك", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "الهدف الرئيسي في معظم النهايات هو خلق بيدق سالك من أغلبية بيادقك." },
    { name: "تجاهل أهمية مربع الترقية", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "تأكد أن ملكك يسيطر على مربع الترقية قبل دفع البيدق للأمام." },
    { name: "التعادل في مواقف رابحة بسبب الملل", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "النهاية تتطلب صبراً وتركيزاً شديداً. لا تفقد الأمل أو تستهتر بالخصم." },
    { name: "إهمال نهاية (رخ ضد فيل)", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "تعلم الدفاع في هذه النهايات لإنقاذ نقاط ثمينة عندما يبدو الموقف خاسراً." },
    { name: "تجاهل الزوكزوانج (Zugzwang)", cat: "نهاية", fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", advice: "الزوكزوانج هو أن يكون أي تحرك تقوم به يضعف موقفك. استخدمه لصالحك." }
  ];

  const filteredMistakes = filter === 'الكل' ? allMistakes : allMistakes.filter(m => m.cat === filter);

  return (
    <Layout title="أخطاء شائعة" onBack={onBack}>
      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
        {['الكل', 'افتتاح', 'وسط اللعب', 'نهاية'].map(f => (
          <button 
            key={f}
            onClick={() => setFilter(f as any)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${filter === f ? 'bg-red-500 text-white shadow-md' : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-slate-400 border border-gray-100 dark:border-slate-700'}`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-6 mt-4">
        {filteredMistakes.map((m, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md border-r-4 border-red-500 transform transition-all hover:scale-[1.02]">
            <div className="flex justify-between mb-2">
              <span className="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider">{m.cat}</span>
              <h3 className="font-bold text-lg dark:text-white">{m.name}</h3>
            </div>
            <ChessBoard fen={m.fen} size={280} theme={settings.boardTheme} style={settings.pieceStyle} />
            <div className="mt-4 p-3 bg-gray-50 dark:bg-slate-700 rounded-lg text-sm italic text-gray-600 dark:text-slate-300 leading-relaxed border-l-2 border-amber-300">
              💡 {m.advice}
            </div>
            <button 
              onClick={onLearn}
              className="mt-3 w-full py-2 bg-amber-500 text-white rounded-lg font-bold text-sm hover:bg-amber-600 active:scale-95 transition-all shadow-sm"
            >
              تعلمت هذا الخطأ ✅
            </button>
          </div>
        ))}
        {filteredMistakes.length === 0 && <div className="text-center py-10 opacity-50">لا توجد أخطاء في هذا القسم حالياً.</div>}
      </div>
    </Layout>
  );
};

const ThinkingView = ({ onBack, settings, onComplete }: { onBack: () => void, settings: Settings, onComplete: () => void }) => {
  const [data, setData] = useState<ThinkingChallenge | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchNew = () => {
    setLoading(true);
    setShowExplanation(false);
    getThinkingChallenge(settings.difficulty).then(d => {
      setData(d);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchNew();
  }, [settings.difficulty]);

  if (loading) return <Layout title="تحدي تفكير" onBack={onBack}><div className="text-center py-20 dark:text-slate-400 animate-pulse text-lg">نبحث عن فكرة عبقرية لتتحداك... ♟️</div></Layout>;

  return (
    <Layout title="تحدي تفكير" onBack={onBack}>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md space-y-6">
        <h3 className="text-xl font-bold text-center dark:text-white px-2 leading-relaxed">ما هي الفكرة الاستراتيجية العميقة هنا؟</h3>
        <ChessBoard fen={data?.fen || ""} theme={settings.boardTheme} style={settings.pieceStyle} />
        
        {!showExplanation ? (
          <div className="text-center">
            <p className="text-gray-500 dark:text-slate-400 mb-6 text-sm px-4">لا تنظر للنقلات، انظر للمستقبل... ما هو هدف الأبيض أو الأسود الحقيقي؟</p>
            <button 
              onClick={() => {
                setShowExplanation(true);
                onComplete();
              }}
              className="bg-purple-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-purple-700 shadow-xl active:scale-95 transition-all border-b-4 border-purple-800"
            >
              اكتشف الفكرة 🧠
            </button>
          </div>
        ) : (
          <div className="animate-fade-in space-y-4">
            <div className="bg-purple-50 dark:bg-purple-900/30 p-5 rounded-xl border border-purple-200 dark:border-purple-700 shadow-inner">
              <h4 className="font-bold text-purple-900 dark:text-purple-200 text-lg mb-3 underline decoration-purple-300 underline-offset-4">{data?.concept}</h4>
              <p className="text-purple-800 dark:text-purple-100 leading-relaxed text-sm whitespace-pre-line">{data?.explanation}</p>
            </div>
            <button 
              onClick={fetchNew}
              className="w-full py-3 bg-purple-600 text-white font-bold rounded-xl shadow-lg hover:bg-purple-700 transition-all flex items-center justify-center gap-2"
            >
              <span>تحدي استراتيجي جديد</span>
              <span className="text-xl">🔄</span>
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
};

const EvaluationView = ({ onBack, settings }: { onBack: () => void, settings: Settings }) => {
  const [fen, setFen] = useState('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3');
  const [evalResult, setEvalResult] = useState<{evaluation: string, plan: string, bestSide: string} | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEval = async () => {
    setLoading(true);
    try {
      const res = await evaluatePosition(fen);
      setEvalResult(res);
    } catch (e) {
      alert("خطأ في قراءة FEN أو في الاتصال");
    }
    setLoading(false);
  };

  return (
    <Layout title="تقييم موقف" onBack={onBack}>
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md space-y-4">
        <ChessBoard fen={fen} theme={settings.boardTheme} style={settings.pieceStyle} />
        <div className="space-y-2">
          <label className="block text-sm font-bold text-gray-600 dark:text-slate-300">أدخل وضعية FEN:</label>
          <input 
            type="text" 
            value={fen} 
            onChange={(e) => setFen(e.target.value)}
            className="w-full p-3 border border-gray-200 dark:border-slate-700 dark:bg-slate-900 dark:text-white rounded-lg text-xs font-mono focus:ring-2 focus:ring-green-500 outline-none"
            placeholder="e.g. rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
          />
        </div>
        <button 
          onClick={handleEval}
          disabled={loading}
          className="w-full bg-green-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-green-700 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <span className="animate-spin">🌀</span>
          ) : (
            <span>تحليل ذكاء اصطناعي عميق 📊</span>
          )}
        </button>

        {evalResult && (
          <div className="bg-gray-50 dark:bg-slate-900/50 p-5 rounded-xl space-y-4 border border-green-100 dark:border-green-900 shadow-inner animate-fade-in">
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-700 dark:text-slate-300">الطرف الأفضل:</span>
              <span className="bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-amber-200">{evalResult.bestSide}</span>
            </div>
            <div className="border-t dark:border-slate-700 pt-3">
              <p className="font-bold text-gray-700 dark:text-slate-300 text-xs uppercase tracking-widest mb-1">التحليل:</p>
              <p className="text-gray-600 dark:text-slate-400 text-sm leading-relaxed">{evalResult.evaluation}</p>
            </div>
            <div className="border-t dark:border-slate-700 pt-3">
              <p className="font-bold text-gray-700 dark:text-slate-300 text-xs uppercase tracking-widest mb-1">الخطة المقترحة:</p>
              <p className="text-gray-600 dark:text-slate-400 text-sm leading-relaxed">{evalResult.plan}</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

const ProgressView = ({ onBack, progress }: { onBack: () => void, progress: UserProgress }) => {
  return (
    <Layout title="تقدمي" onBack={onBack}>
      <div className="space-y-4">
        <StatCard label="تمارين مكتملة" value={progress.exercisesCompleted} icon="🏆" />
        <StatCard label="أخطاء تعلمتها" value={progress.totalErrorsLearned} icon="🛡️" />
        <StatCard label="أيام الالتزام" value={progress.streakDays} icon="🔥" />
        
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg text-center border-t-8 border-amber-500">
          <p className="text-gray-400 dark:text-slate-500 mb-2 uppercase tracking-widest text-[10px] font-bold">رتبتك الحالية</p>
          <div className="text-3xl font-black text-amber-600 dark:text-amber-400 mb-4 tracking-tight">طالب شطرنج مجتهد</div>
          <div className="mt-4 w-full bg-gray-100 dark:bg-slate-700 rounded-full h-4 shadow-inner">
            <div className="bg-gradient-to-r from-amber-400 to-amber-600 h-4 rounded-full transition-all duration-1000 relative" style={{ width: `${Math.min(100, progress.exercisesCompleted * 2)}%` }}>
               <div className="absolute -right-2 -top-1 w-6 h-6 bg-white border-4 border-amber-500 rounded-full shadow-md"></div>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">مستوى التقدم العام: {Math.min(100, progress.exercisesCompleted * 2)}%</p>
        </div>
      </div>
    </Layout>
  );
};

const StatCard = ({ label, value, icon }: { label: string, value: number, icon: string }) => (
  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-md flex items-center justify-between border border-gray-50 dark:border-slate-700 transform transition-transform hover:translate-y-[-2px]">
    <div className="text-5xl drop-shadow-sm">{icon}</div>
    <div className="text-right">
      <p className="text-gray-400 dark:text-slate-500 text-[10px] font-black uppercase tracking-widest">{label}</p>
      <p className="text-3xl font-black dark:text-white">{value}</p>
    </div>
  </div>
);

const SettingsView = ({ onBack, settings, setSettings, onReset }: { onBack: () => void, settings: Settings, setSettings: React.Dispatch<React.SetStateAction<Settings>>, onReset: () => void }) => {
  const themes: BoardTheme[] = ['Classic', 'Blue', 'Green', 'Wood', 'Marble', 'Midnight'];
  const styles: PieceStyle[] = ['Standard', 'Contrast', 'Royal', 'Modern', 'Golden', 'Neon', 'Vintage', 'Shadow'];

  return (
    <Layout title="الإعدادات" onBack={onBack}>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-md space-y-8">
        
        <div className="flex items-center justify-between border-b dark:border-slate-700 pb-4">
          <div className="flex flex-col">
            <span className="font-bold dark:text-white">الوضع المظلم</span>
            <span className="text-[10px] text-gray-400">تحويل الواجهة للون الليلي</span>
          </div>
          <button 
            onClick={() => setSettings({ ...settings, darkMode: !settings.darkMode })}
            className={`w-14 h-7 rounded-full p-1 transition-colors relative shadow-inner ${settings.darkMode ? 'bg-amber-500' : 'bg-gray-300'}`}
          >
            <div className={`bg-white w-5 h-5 rounded-full transition-all duration-300 absolute top-1 ${settings.darkMode ? 'left-8' : 'left-1'} shadow-md`}></div>
          </button>
        </div>

        <div>
          <label className="block font-black text-xs uppercase tracking-widest mb-3 dark:text-white border-r-4 border-amber-500 pr-2">مستوى الشرح</label>
          <div className="flex gap-2">
            {(['مبتدئ', 'متوسط', 'متقدم'] as Difficulty[]).map(lvl => (
              <button 
                key={lvl}
                onClick={() => setSettings({ ...settings, difficulty: lvl })}
                className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all text-sm ${settings.difficulty === lvl ? 'bg-amber-100 dark:bg-amber-900 border-amber-500 text-amber-700 dark:text-amber-200 shadow-md scale-105' : 'bg-gray-50 dark:bg-slate-700 border-gray-100 dark:border-slate-600 dark:text-slate-300 opacity-60'}`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-black text-xs uppercase tracking-widest mb-3 dark:text-white border-r-4 border-blue-500 pr-2">سمة الرقعة</label>
          <div className="grid grid-cols-3 gap-2">
            {themes.map(th => (
              <button 
                key={th}
                onClick={() => setSettings({ ...settings, boardTheme: th })}
                className={`py-2 px-1 rounded-lg font-bold border-2 transition-all text-xs ${settings.boardTheme === th ? 'bg-blue-100 dark:bg-blue-900 border-blue-500 text-blue-700 dark:text-blue-200 shadow-inner ring-2 ring-blue-200' : 'bg-gray-50 dark:bg-slate-700 border-gray-100 dark:border-slate-600 dark:text-slate-300'}`}
              >
                {th === 'Classic' ? 'كلاسيك' : th === 'Blue' ? 'أزرق' : th === 'Green' ? 'أخضر' : th === 'Wood' ? 'خشبي' : th === 'Marble' ? 'رخامي' : 'ليلي'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-black text-xs uppercase tracking-widest mb-3 dark:text-white border-r-4 border-purple-500 pr-2">شكل وتصميم القطع</label>
          <div className="grid grid-cols-2 gap-3">
            {styles.map(st => (
              <button 
                key={st}
                onClick={() => setSettings({ ...settings, pieceStyle: st })}
                className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${settings.pieceStyle === st ? 'bg-purple-100 dark:bg-purple-900 border-purple-500 shadow-md ring-2 ring-purple-200 dark:ring-purple-800 scale-[1.03]' : 'bg-gray-50 dark:bg-slate-700 border-gray-100 dark:border-slate-600'}`}
              >
                <div className="flex gap-4 text-3xl font-serif">
                   <span className={PIECE_STYLES[st].white}>
                     {/* Preview pieces correctly based on PieceStyle values */}
                     {st === 'Modern' ? '◆' : st === 'Shadow' ? '★' : st === 'Vintage' ? 'K' : '♔'}
                   </span>
                   <span className={PIECE_STYLES[st].black}>
                     {st === 'Modern' ? '▲' : st === 'Shadow' ? '⋀' : st === 'Vintage' ? 'n' : '♞'}
                   </span>
                </div>
                <span className={`text-[10px] font-black uppercase tracking-tighter ${settings.pieceStyle === st ? 'text-purple-700 dark:text-purple-200' : 'text-gray-400 dark:text-slate-500'}`}>
                  {st === 'Standard' ? 'أساسي' : st === 'Contrast' ? 'تباين' : st === 'Royal' ? 'ملكي (كلاسيك)' : st === 'Modern' ? 'هندسي' : st === 'Golden' ? 'ذهبي' : st === 'Neon' ? 'نيون' : st === 'Vintage' ? 'أحرف' : st === 'Shadow' ? 'بسيط' : 'شكل جديد'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-gray-100 dark:border-slate-700">
          <button 
            onClick={() => {
              if (confirm("هل أنت متأكد من مسح جميع التقدم؟ لا يمكن التراجع عن هذه الخطوة!")) onReset();
            }}
            className="w-full py-4 text-red-500 dark:text-red-400 font-bold hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all border-2 border-dashed border-red-200 dark:border-red-800"
          >
            إعادة تعيين الرحلة التدريبية ⚠️
          </button>
        </div>
      </div>
    </Layout>
  );
};

export default App;
