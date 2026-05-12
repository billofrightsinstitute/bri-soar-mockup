import { notFound } from "next/navigation";
import { fetchMeetingClips } from "@/lib/api";
import { MeetingView } from "@/components/MeetingView";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ mediaId: string }>;
  searchParams: Promise<{ clip?: string }>;
}

export default async function MeetingPage({ params, searchParams }: PageProps) {
  const { mediaId } = await params;
  const { clip } = await searchParams;

  const clips = await fetchMeetingClips(mediaId);
  if (clips.length === 0) notFound();

  const initialClipId = clip ? Number(clip) : undefined;

  return <MeetingView clips={clips} initialClipId={initialClipId} />;
}
