import type { BriExamplesResponse, BriExample } from "./types";
import { withStudentTopicsForMockup } from "./studentTopics";

const ENDPOINT =
  "https://bri-citizen-portal-admin-dashboard.vercel.app/api/public/bri-examples";

export async function fetchBriExamples(): Promise<BriExamplesResponse> {
  const res = await fetch(ENDPOINT, {
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    throw new Error(`Failed to load BRI examples: ${res.status}`);
  }
  const data: BriExamplesResponse = await res.json();
  return {
    ...data,
    examples: withStudentTopicsForMockup(data.examples),
  };
}

export async function fetchExample(id: number): Promise<BriExample | null> {
  const data = await fetchBriExamples();
  return data.examples.find((e) => e.id === id) ?? null;
}

export async function fetchMeetingClips(
  mediaId: string,
): Promise<BriExample[]> {
  const data = await fetchBriExamples();
  return data.examples
    .filter((e) => e.media_id === mediaId)
    .sort((a, b) => a.clip_start_sec - b.clip_start_sec);
}
