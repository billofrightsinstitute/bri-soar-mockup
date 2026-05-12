import type { BriExample } from "./types";

/**
 * Mock “student lens” topics for the educator landing filter. Values are stored
 * on `primary_topic`; labels are resolved in `topicLabel` (see `lib/bri.ts`).
 */
export const STUDENT_TOPIC_ORDER = [
  "subway_surfers",
  "viral_dare_videos",
  "phones_at_school",
  "ai_homework",
  "dress_codes",
  "student_protests",
  "cyberbullying_rumors",
  "esports_streaming",
  "vaping_policy",
  "meme_misinformation",
  "locker_privacy",
  "yearbook_free_speech",
  "sports_betting_ads",
  "deepfakes_and_friends",
  "campus_speech_online",
] as const;

export type StudentTopicKey = (typeof STUDENT_TOPIC_ORDER)[number];

/** Human-readable labels for filter UI and cards */
export const STUDENT_TOPIC_LABELS: Record<StudentTopicKey, string> = {
  subway_surfers:
    "Subway Surfers (the game) & 'subway surfing' stunt-trend clips",
  viral_dare_videos: "Other viral dare videos & real-world risk",
  phones_at_school: "Phones in school & classroom bans",
  ai_homework: "ChatGPT, AI & homework integrity",
  dress_codes: "Dress codes & what schools can regulate",
  student_protests: "Walkouts, protests & student voice",
  cyberbullying_rumors: "Cyberbullying & rumor chains",
  esports_streaming: "Esports, Twitch & time at school",
  vaping_policy: "Vaping, Juul culture & school rules",
  meme_misinformation: "Memes that spread like facts",
  locker_privacy: "Locker & backpack searches",
  yearbook_free_speech: "Yearbooks & what you’re allowed to say",
  sports_betting_ads: "Sports betting ads during games",
  deepfakes_and_friends: "Deepfakes, filters & consent",
  campus_speech_online: "What you post vs. what you say at school",
};

export function isStudentTopicKey(v: string): v is StudentTopicKey {
  return (STUDENT_TOPIC_ORDER as readonly string[]).includes(v);
}

export function studentTopicForClip(clipId: number): StudentTopicKey {
  const i = Math.abs(clipId) % STUDENT_TOPIC_ORDER.length;
  return STUDENT_TOPIC_ORDER[i]!;
}

/** Overrides API `primary_topic` so topic filters read like student interests. */
export function withStudentTopicsForMockup(
  examples: BriExample[],
): BriExample[] {
  return examples.map((e) => ({
    ...e,
    primary_topic: studentTopicForClip(e.id),
  }));
}
