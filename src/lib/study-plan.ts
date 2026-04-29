import { addDays, differenceInDays, endOfDay, isoDay, startOfDay } from "@/lib/dates";

export type StudyPlanTopic = {
  topic: string;
  weight: number;
  accuracy?: number;
};

export type PlannedTask = {
  date: string;
  taskType: "LEARN" | "REVIEW" | "QUIZ" | "REVISION" | "FLASHCARDS";
  title: string;
  topic?: string;
  estimatedMinutes: number;
  metadata?: Record<string, string | number>;
};

export type StudyPlanInput = {
  examDate: Date;
  dailyStudyMinutes: number;
  topics: StudyPlanTopic[];
};

export function buildStudyPlan(input: StudyPlanInput): PlannedTask[] {
  const today = startOfDay(new Date());
  const lastStudyDay = addDays(startOfDay(input.examDate), -1);

  if (lastStudyDay < today) return [];

  const totalDays = Math.max(1, differenceInDays(today, lastStudyDay) + 1);
  const revisionDays = Math.max(1, Math.floor(totalDays * 0.2));

  const availableDates = Array.from({ length: totalDays }, (_, index) => addDays(today, index));
  const learningDates = availableDates.slice(0, Math.max(1, availableDates.length - revisionDays));
  const revisionDates = availableDates.slice(learningDates.length);

  const usage = new Map<string, number>();
  const tasks: PlannedTask[] = [];

  const sortedTopics = [...input.topics]
    .map((topic) => ({
      ...topic,
      accuracy: topic.accuracy ?? 0,
      priority: (topic.weight || 1) * 1.5 + (1 - (topic.accuracy ?? 0)) * 3,
    }))
    .sort((a, b) => b.priority - a.priority);

  const dailyMinutes = Math.max(15, input.dailyStudyMinutes);
  const learnMinutes = Math.max(25, Math.floor(dailyMinutes * 0.55));
  const reviewMinutes = Math.max(15, Math.floor(dailyMinutes * 0.3));
  const quizMinutes = Math.max(20, Math.floor(dailyMinutes * 0.45));

  function placeTask(task: Omit<PlannedTask, "date">, preferredDate: Date, pool: Date[]) {
    const startIndex = Math.max(
      0,
      pool.findIndex((candidate) => startOfDay(candidate).getTime() >= startOfDay(preferredDate).getTime()),
    );

    for (let i = startIndex; i < pool.length; i += 1) {
      const key = isoDay(pool[i]);
      const used = usage.get(key) ?? 0;
      if (used + task.estimatedMinutes <= dailyMinutes || used === 0) {
        usage.set(key, used + task.estimatedMinutes);
        tasks.push({ ...task, date: key });
        return pool[i];
      }
    }

    const fallback = pool[pool.length - 1] ?? preferredDate;
    const fallbackKey = isoDay(fallback);
    usage.set(fallbackKey, (usage.get(fallbackKey) ?? 0) + task.estimatedMinutes);
    tasks.push({ ...task, date: fallbackKey });
    return fallback;
  }

  sortedTopics.forEach((topic, index) => {
    const learnDate = learningDates[Math.min(index, learningDates.length - 1)] ?? learningDates[0] ?? today;
    const actualLearnDate = placeTask(
      {
        taskType: "LEARN",
        title: `Learn ${topic.topic}`,
        topic: topic.topic,
        estimatedMinutes: learnMinutes,
        metadata: { weight: topic.weight },
      },
      learnDate,
      learningDates.length ? learningDates : availableDates,
    );

    for (const offset of [1, 3, 7]) {
      const reviewDate = addDays(actualLearnDate, offset);
      if (reviewDate <= lastStudyDay) {
        placeTask(
          {
            taskType: "REVIEW",
            title: `Review ${topic.topic}`,
            topic: topic.topic,
            estimatedMinutes: reviewMinutes,
            metadata: { offset },
          },
          reviewDate,
          availableDates,
        );
      }
    }

    if ((topic.accuracy ?? 0) < 0.7) {
      const quizDate = addDays(actualLearnDate, 5);
      if (quizDate <= endOfDay(lastStudyDay)) {
        placeTask(
          {
            taskType: "QUIZ",
            title: `Weak-topic quiz: ${topic.topic}`,
            topic: topic.topic,
            estimatedMinutes: quizMinutes,
            metadata: { focus: "weak-topic" },
          },
          quizDate,
          availableDates,
        );
      }
    }
  });

  revisionDates.forEach((date, index) => {
    const rotation: PlannedTask[] = [
      {
        date: isoDay(date),
        taskType: "REVISION",
        title: "Mixed revision block",
        estimatedMinutes: dailyMinutes,
      },
      {
        date: isoDay(date),
        taskType: "QUIZ",
        title: "Exam-style timed quiz",
        estimatedMinutes: dailyMinutes,
      },
      {
        date: isoDay(date),
        taskType: "FLASHCARDS",
        title: "Spaced repetition catch-up",
        estimatedMinutes: dailyMinutes,
      },
    ];

    const chosen = rotation[index % rotation.length];
    tasks.push(chosen);
  });

  return tasks.sort((a, b) => a.date.localeCompare(b.date));
}
