// 考前智慧排程規劃模組 (JLPT 2027 第 1 回倒數排程引擎)

// 2027 年第 1 回 JLPT 考試預計於 2027 年 7 月 4 日（7 月第一個週日）
export const ACTUAL_EXAM_DATE_STRING = '2027-07-04';
// 考前一週衝刺目標日：2027 年 6 月 27 日
export const TARGET_EXAM_DATE_STRING = '2027-06-27';

export interface ExamScheduleInfo {
  examDate: string;
  targetDate: string;
  daysLeft: number;
  examDaysLeft: number;
  totalWords: number;
  unmasteredWords: number;     // 尚未完全記熟的單字總量 (含待複習、學習中、全新單字)
  unlearnedWords: number;      // 相容舊欄位別名
  masteredWords: number;
  dailyQuota: number;          // 今日動態建議單次背誦量 (最低下限 15 字)
  suggestedPaceText: string;
}

/**
 * 計算距離目標日期（預設 2027 年 7 月 JLPT 考前一週）的剩餘天數
 */
export const getDaysUntilTarget = (targetDateStr: string = TARGET_EXAM_DATE_STRING): number => {
  const target = new Date(targetDateStr + 'T00:00:00');
  const now = new Date();
  const diffTime = target.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
};

/**
 * 依據剩餘未記熟單字與剩餘天數，動態計算每次學習批次大小（最低下限 15 字）
 */
export const calculateDynamicBatchSize = (
  unmasteredCount: number,
  daysLeft: number = getDaysUntilTarget()
): number => {
  if (unmasteredCount <= 0) return 15;
  const calculated = Math.ceil(unmasteredCount / Math.max(1, daysLeft));
  return Math.max(15, calculated);
};

/**
 * 取得完整的排程進度分析數據
 */
export const getExamScheduleInfo = (
  totalWordsCount: number,
  unmasteredCount: number,
  masteredCount: number
): ExamScheduleInfo => {
  const daysLeft = getDaysUntilTarget(TARGET_EXAM_DATE_STRING);
  const examDaysLeft = getDaysUntilTarget(ACTUAL_EXAM_DATE_STRING);
  const dailyQuota = calculateDynamicBatchSize(unmasteredCount, daysLeft);

  let paceText = `距離 2027 年 7 月 JLPT 考前衝刺目標剩餘 ${daysLeft} 天`;
  if (daysLeft <= 30) {
    paceText = `⚠️ 進入考前最後 ${daysLeft} 天衝刺階段！每次建議背 ${dailyQuota} 字`;
  }

  return {
    examDate: ACTUAL_EXAM_DATE_STRING,
    targetDate: TARGET_EXAM_DATE_STRING,
    daysLeft,
    examDaysLeft,
    totalWords: totalWordsCount,
    unmasteredWords: unmasteredCount,
    unlearnedWords: unmasteredCount,
    masteredWords: masteredCount,
    dailyQuota,
    suggestedPaceText: paceText
  };
};
