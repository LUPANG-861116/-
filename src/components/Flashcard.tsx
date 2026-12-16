import React, { useState, useEffect } from 'react';
import type { VocabWord, RatingGrade, WordSRSData } from '../types';
import { speakJapanese } from '../utils/speech';
import {
  predictNextInterval,
  isFavorite,
  toggleFavorite,
  getAppliedWord,
  saveCustomWordOverride,
  removeCustomWordOverride
} from '../utils/srsEngine';
import {
  Volume2,
  VolumeX,
  Eye,
  Check,
  X,
  ArrowLeft,
  Clock,
  Calendar,
  Star,
  Gauge,
  Edit3,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface FlashcardProps {
  word: VocabWord;
  srsData: WordSRSData;
  currentIndex: number;
  totalCards: number;
  onRate: (grade: RatingGrade) => void;
  onBack: () => void;
}

export const Flashcard: React.FC<FlashcardProps> = ({
  word,
  srsData,
  currentIndex,
  totalCards,
  onRate,
  onBack
}) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showProMode, setShowProMode] = useState(false);
  const [isStarred, setIsStarred] = useState(false);

  // 套用使用者自訂釋義後的單字狀態
  const [activeWord, setActiveWord] = useState<VocabWord>(() => getAppliedWord(word));

  // 編輯釋義狀態
  const [isEditing, setIsEditing] = useState(false);
  const [editMeaning, setEditMeaning] = useState('');
  const [editExampleMeaning, setEditExampleMeaning] = useState('');
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);

  // 自動發音開關（預設為開啟 True，保存在 localStorage）
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(() => {
    return localStorage.getItem('nihongo_autoplay_audio') !== 'false';
  });

  // 自然人聲語速調整（基準標準速設為 1.1x 俐落真人語速）
  const [speechRate, setSpeechRate] = useState<number>(() => {
    const saved = localStorage.getItem('nihongo_speech_rate');
    return saved ? parseFloat(saved) : 1.1;
  });

  // 切換自動發音
  const toggleAutoPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAutoPlayAudio(prev => {
      const next = !prev;
      localStorage.setItem('nihongo_autoplay_audio', String(next));
      return next;
    });
  };

  // 切換語速 (1.1x 標準基準 -> 0.9x 慢速 -> 1.25x 快速)
  const cycleSpeechRate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSpeechRate(prev => {
      let next = 1.1;
      if (prev === 1.1) next = 0.9;
      else if (prev === 0.9) next = 1.25;
      else next = 1.1;
      localStorage.setItem('nihongo_speech_rate', String(next));
      return next;
    });
  };

  // 當單字切換時重設狀態，並在自動發音開啟時自動播放真人發音
  useEffect(() => {
    setIsRevealed(false);
    setIsEditing(false);
    setIsStarred(isFavorite(word.id));
    setActiveWord(getAppliedWord(word));

    if (autoPlayAudio) {
      // 換卡時立即自動發音，使用自然語速
      speakJapanese(word.reading, speechRate);
    }
  }, [word.id, autoPlayAudio, speechRate]);

  // 開啟編輯模式
  const handleOpenEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditMeaning(activeWord.meaning);
    setEditExampleMeaning(activeWord.exampleMeaning);
    setIsEditing(true);
  };

  // 儲存編輯
  const handleSaveEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editMeaning.trim()) return;
    saveCustomWordOverride(word.id, {
      meaning: editMeaning.trim(),
      exampleMeaning: editExampleMeaning.trim()
    });
    setActiveWord(getAppliedWord(word));
    setIsEditing(false);
    setSaveSuccessToast(true);
    setTimeout(() => setSaveSuccessToast(false), 2200);
  };

  // 還原預設字典釋義
  const handleResetDefault = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeCustomWordOverride(word.id);
    setActiveWord({ ...word, isCustomized: false });
    setIsEditing(false);
    setSaveSuccessToast(true);
    setTimeout(() => setSaveSuccessToast(false), 2200);
  };

  // 取消編輯
  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  // 收藏切換
  const handleToggleStar = (e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = toggleFavorite(word.id);
    setIsStarred(updated);
  };

  // 播放日語發音
  const handleSpeak = async (e?: React.MouseEvent, text?: string) => {
    if (e) e.stopPropagation();
    setIsPlayingAudio(true);
    await speakJapanese(text || word.reading, speechRate);
    setIsPlayingAudio(false);
  };

  // 預測各選項的下次出現間隔
  const againPrediction = predictNextInterval(srsData, 'again');
  const goodPrediction = predictNextInterval(srsData, 'good');
  const hardPrediction = predictNextInterval(srsData, 'hard');
  const easyPrediction = predictNextInterval(srsData, 'easy');

  // 鍵盤快捷鍵支援
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setIsRevealed(prev => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleSpeak();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setIsStarred(toggleFavorite(word.id));
      } else if (isRevealed) {
        if (e.key === '1') {
          e.preventDefault();
          onRate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          onRate('hard');
        } else if (e.key === '3') {
          e.preventDefault();
          onRate('good');
        } else if (e.key === '4') {
          e.preventDefault();
          onRate('easy');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRevealed, word]);

  // 詞性標籤顏色
  const getPosBadgeColor = (pos: string) => {
    switch (pos) {
      case '動詞':
        return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'い形容詞':
      case 'な形容詞':
        return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case '名詞':
        return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case '副詞':
        return 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  const progressPercent = Math.round(((currentIndex + 1) / totalCards) * 100);

  return (
    <div className="max-w-lg mx-auto px-4 py-4 sm:py-6 space-y-4">
      {/* Top Header Bar: Back, Level badge & Audio controls */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-medium gap-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Auto-Play Audio Toggle */}
          <button
            onClick={toggleAutoPlay}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold text-[11px] transition-all cursor-pointer ${
              autoPlayAudio
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/80 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'
            }`}
            title="點擊切換是否換卡自動發音"
          >
            {autoPlayAudio ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoPlayAudio ? '自動發音' : '手動發音'}</span>
          </button>

          {/* Speech Rate Selector */}
          <button
            onClick={cycleSpeechRate}
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] hover:border-slate-300 dark:hover:border-slate-600 transition-all cursor-pointer"
            title="點擊切換發音語速 (1.0x 標準 / 0.9x 慢速 / 1.25x 快速)"
          >
            <Gauge className="w-3 h-3 text-rose-500" />
            <span>{speechRate === 1.1 ? '1.0x 標準' : speechRate === 0.9 ? '0.9x 慢速' : '1.25x 快速'}</span>
          </button>

          {/* Level Badge */}
          <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold rounded-md text-[11px]">
            {word.level}
          </span>
          <span className="text-[11px] text-slate-400">
            {currentIndex + 1}/{totalCards}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-gradient-to-r from-rose-500 to-amber-500 h-full rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* MAIN FLASHCARD (Tap to reveal Chinese meaning & example translation) */}
      <div
        onClick={() => setIsRevealed(prev => !prev)}
        className={`group relative w-full bg-white dark:bg-slate-800 border-2 rounded-3xl p-6 sm:p-8 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer select-none ${
          isRevealed
            ? 'border-rose-300 dark:border-rose-800/80 ring-4 ring-rose-500/10'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
      >
        {/* Top Badges & Audio / Star Speaker */}
        <div className="flex items-center justify-between gap-2">
          {/* Part of Speech Badge */}
          <span
            className={`px-3 py-1 text-xs font-bold rounded-full border ${getPosBadgeColor(
              word.partOfSpeech
            )}`}
          >
            {word.partOfSpeech}
          </span>

          <div className="flex items-center gap-1.5">
            {/* Star Favorite Button */}
            <button
              onClick={handleToggleStar}
              className={`p-2 rounded-2xl transition-all cursor-pointer ${
                isStarred
                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 shadow-xs scale-105'
                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title={isStarred ? '已加入星號收藏（點擊取消）' : '加入星號收藏 (快捷鍵 S)'}
            >
              <Star className={`w-5 h-5 ${isStarred ? 'fill-current' : ''}`} />
            </button>

            {/* Audio Pronunciation Button */}
            <button
              onClick={(e) => handleSpeak(e)}
              className={`p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 active:scale-90 transition-all cursor-pointer ${
                isPlayingAudio ? 'animate-pulse scale-105' : ''
              }`}
              title="播放日語發音 (快捷鍵 R)"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 標準單字顯示畫面 */}
        <div className="text-center py-6 sm:py-8 space-y-2">
          {/* Hiragana Reading & Romaji */}
          <div className="flex items-center justify-center gap-2 text-rose-500 dark:text-rose-400 font-semibold text-base sm:text-lg">
            <span>{activeWord.reading}</span>
            <span className="text-xs text-slate-400 font-normal">({activeWord.romaji})</span>
          </div>

          {/* Big Japanese Kanji / Word */}
          <h2 className="text-4xl sm:text-5xl font-black text-slate-800 dark:text-slate-100 tracking-wide font-sans py-1">
            {activeWord.word}
          </h2>

          {/* SRS Mastery Tag */}
          <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
            {srsData.reps > 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                已連續答對 {srsData.reps} 次 • 間隔 {srsData.interval}d
              </span>
            ) : srsData.wrongCount > 0 ? (
              <span className="text-rose-500 font-semibold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                曾答錯 {srsData.wrongCount} 次 (今日加強中)
              </span>
            ) : (
              <span>全新單字</span>
            )}
          </div>
        </div>

        {/* Success Toast */}
        {saveSuccessToast && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mb-2 p-2.5 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 animate-fadeIn"
          >
            <Check className="w-4 h-4 text-emerald-500" />
            <span>✓ 中文釋義已更新儲存！</span>
          </div>
        )}

        {/* Example Sentence Section */}
        <div className="mt-2 p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>日文例句</span>
            <button
              onClick={(e) => handleSpeak(e, activeWord.example)}
              className="text-slate-400 hover:text-rose-500 transition-colors p-1 cursor-pointer"
              title="朗讀例句"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Japanese Sentence */}
          <p className="text-base sm:text-lg text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
            {activeWord.example}
          </p>

          {/* Example Chinese Translation (Revealed when card is clicked) */}
          {isRevealed && (
            <p className="text-sm text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 animate-fadeIn font-normal">
              {activeWord.exampleMeaning}
            </p>
          )}
        </div>

        {/* Word Chinese Meaning / Inline Edit Section */}
        {isRevealed ? (
          !isEditing ? (
            <div className="mt-4 p-4 bg-gradient-to-r from-rose-50 to-amber-50 dark:from-rose-950/30 dark:to-amber-950/20 border border-rose-200/60 dark:border-rose-900/40 rounded-2xl space-y-2 animate-fadeIn relative">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                  中文釋義
                </span>
                <div className="flex items-center gap-1.5">
                  {activeWord.isCustomized && (
                    <span className="text-[10px] px-2 py-0.5 bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 rounded-md font-bold flex items-center gap-0.5">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>自訂修訂</span>
                    </span>
                  )}
                  <button
                    onClick={handleOpenEdit}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 px-2.5 py-1 rounded-xl border border-rose-200 dark:border-rose-800/60 shadow-2xs font-bold transition-all cursor-pointer"
                    title="手動編輯中文釋義與例句翻譯"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>編輯釋義</span>
                  </button>
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 text-center py-1">
                {activeWord.meaning}
              </p>
            </div>
          ) : (
            /* Inline Edit Mode Form */
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 p-4 bg-white dark:bg-slate-850 border-2 border-rose-400 dark:border-rose-600 rounded-2xl space-y-3 shadow-lg animate-fadeIn text-left"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4" />
                  <span>手動校正中文釋義與翻譯</span>
                </span>
                <span className="text-[10px] text-slate-400">
                  修改將永久保存在手機本機
                </span>
              </div>

              {/* Meaning Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  單字中文意思：
                </label>
                <input
                  type="text"
                  value={editMeaning}
                  onChange={(e) => setEditMeaning(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="輸入精確繁體中文意思..."
                  className="w-full px-3 py-2 text-sm font-semibold rounded-xl border border-rose-200 dark:border-rose-800/80 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              {/* Example Translation Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  例句中文翻譯：
                </label>
                <input
                  type="text"
                  value={editExampleMeaning}
                  onChange={(e) => setEditExampleMeaning(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="輸入例句繁體中文翻譯..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-between pt-1 gap-2">
                {activeWord.isCustomized ? (
                  <button
                    onClick={handleResetDefault}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-all cursor-pointer"
                    title="刪除自訂修改，恢復官方字典預設"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>還原預設</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCancelEdit}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>儲存修改</span>
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Tap Hint Cue */
          <div className="mt-4 py-3 text-center text-xs font-medium text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5 group-hover:text-rose-500 transition-colors">
            <Eye className="w-4 h-4" />
            <span>單點字卡 查看中文釋義與例句翻譯</span>
          </div>
        )}
      </div>

      {/* BOTTOM ACTION BUTTONS: 不會 ❌ / 會(不看漢字不會) 🤔 / 會 ✅ / 已掌握 ⭐ */}
      <div className="pt-2 space-y-3">
        {!showProMode ? (
          /* Default Mode: 4 Buttons (不會 / 會(不看漢字不會) / 會 / 已掌握) with Compact Interval Badges */
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* 不會 (Again) */}
            <button
              onClick={() => onRate('again')}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 border-2 border-rose-200 dark:border-rose-900 rounded-2xl font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1 text-sm">
                <X className="w-4 h-4 stroke-[2.5]" />
                <span>不會</span>
              </div>
              <span className="px-1.5 py-0.5 bg-rose-200/80 dark:bg-rose-900/70 text-rose-800 dark:text-rose-200 rounded-lg text-[11px] font-mono font-bold">
                {againPrediction.tag}
              </span>
            </button>

            {/* 會 / 不看漢字不會 (Hard - 天數為會的 1/2) */}
            <button
              onClick={() => onRate('hard')}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-2 border-amber-300 dark:border-amber-800 rounded-2xl font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
              title="看漢字才猜得出意思或唸不出來（間隔為「會」的一半）"
            >
              <div className="text-xs sm:text-sm leading-tight text-center">
                <div>會</div>
                <div className="text-[10px] font-semibold opacity-90">不看漢字不會</div>
              </div>
              <span className="px-1.5 py-0.5 bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 rounded-lg text-[11px] font-mono font-bold">
                {hardPrediction.tag}
              </span>
            </button>

            {/* 會 (Good) */}
            <button
              onClick={() => onRate('good')}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 bg-emerald-500 hover:bg-emerald-600 text-white border-2 border-emerald-600 rounded-2xl font-bold shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1 text-sm">
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>會</span>
              </div>
              <span className="px-1.5 py-0.5 bg-emerald-700/80 text-white rounded-lg text-[11px] font-mono font-bold">
                {goodPrediction.tag}
              </span>
            </button>

            {/* 已掌握 (Easy - 立即已掌握並跳 2 級距複習) */}
            <button
              onClick={() => onRate('easy')}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 bg-blue-500 hover:bg-blue-600 text-white border-2 border-blue-600 rounded-2xl font-bold shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer"
              title="直接標記為已掌握，並跳 2 個複習間隔後再出現"
            >
              <div className="flex items-center gap-1 text-sm whitespace-nowrap">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>已掌握</span>
              </div>
              <span className="px-1.5 py-0.5 bg-blue-700/80 text-white rounded-lg text-[11px] font-mono font-bold">
                {easyPrediction.tag}
              </span>
            </button>
          </div>
        ) : (
          /* Pro Mode: 4-tier SRS Ratings with Compact Tags */
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => onRate('again')}
              className="py-3 px-1.5 bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold rounded-xl text-xs sm:text-sm hover:bg-rose-200 active:scale-95 transition-all cursor-pointer text-center space-y-0.5"
            >
              <div>忘記</div>
              <span className="inline-block px-1.5 py-0.2 bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200 rounded text-[11px] font-mono font-bold">
                {againPrediction.tag}
              </span>
            </button>

            <button
              onClick={() => onRate('hard')}
              className="py-3 px-1.5 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold rounded-xl text-xs sm:text-sm hover:bg-amber-200 active:scale-95 transition-all cursor-pointer text-center space-y-0.5"
            >
              <div>困難</div>
              <span className="inline-block px-1.5 py-0.2 bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 rounded text-[11px] font-mono font-bold">
                {hardPrediction.tag}
              </span>
            </button>

            <button
              onClick={() => onRate('good')}
              className="py-3 px-1.5 bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm hover:bg-emerald-600 active:scale-95 transition-all shadow-xs cursor-pointer text-center space-y-0.5"
            >
              <div>熟悉</div>
              <span className="inline-block px-1.5 py-0.2 bg-emerald-700 text-white rounded text-[11px] font-mono font-bold">
                {goodPrediction.tag}
              </span>
            </button>

            <button
              onClick={() => onRate('easy')}
              className="py-3 px-1.5 bg-blue-500 text-white font-bold rounded-xl text-xs sm:text-sm hover:bg-blue-600 active:scale-95 transition-all shadow-xs cursor-pointer text-center space-y-0.5"
            >
              <div>已掌握</div>
              <span className="inline-block px-1.5 py-0.2 bg-blue-700 text-white rounded text-[11px] font-mono font-bold">
                {easyPrediction.tag}
              </span>
            </button>
          </div>
        )}

        {/* Toggle Pro / Simple mode & Keyboard tips */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-1">
          <span className="hidden sm:inline">
            快捷鍵: 空白鍵(翻牌) • 1(不會) • 2(不看漢字不會) • 3(會) • 4(已掌握) • S(收藏) • R(發音)
          </span>
          <button
            onClick={() => setShowProMode(prev => !prev)}
            className="text-slate-500 hover:text-rose-500 underline ml-auto transition-colors cursor-pointer"
          >
            {showProMode ? '切換為標準四選一模式' : '切換為進階評分模式'}
          </button>
        </div>
      </div>
    </div>
  );
};
