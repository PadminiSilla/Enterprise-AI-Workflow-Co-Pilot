export type SpeakerTurn = {
  speaker: string;
  text: string;
};

export function identifySpeakers(transcript: string): SpeakerTurn[] {
  return transcript
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(/^([^:]{1,40}):\s*(.+)$/);
      return match
        ? { speaker: match[1].trim(), text: match[2].trim() }
        : { speaker: `Speaker ${index + 1}`, text: line };
    });
}

export function extractActionItems(transcript: string) {
  return transcript
    .split(/[.!?]\s+/)
    .map((part) => part.trim())
    .filter((part) => /follow up|send|schedule|review|owner|will|should|action/i.test(part))
    .slice(0, 10)
    .map((text, index) => ({ id: `action-${index + 1}`, text, status: "todo" as const }));
}

export function summarizeTranscript(transcript: string) {
  const compact = transcript.replace(/\s+/g, " ").trim();
  if (!compact) return "No transcript provided.";
  return compact.length > 300 ? `${compact.slice(0, 297)}...` : compact;
}
