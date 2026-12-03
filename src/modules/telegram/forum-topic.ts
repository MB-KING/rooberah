export function isPlaceholderTopicTitle(title: string, threadId: number) {
  const trimmed = title.trim();
  return (
    trimmed.length === 0 ||
    trimmed === String(threadId) ||
    trimmed === `تاپیک ${threadId}`
  );
}

export function chosenTopicTitle(input: {
  explicit?: string | null;
  learned?: string | null;
  threadId: number;
  current?: string | null;
}) {
  const explicit = input.explicit?.trim() ?? "";
  const learned = input.learned?.trim() ?? "";
  const proposed = (explicit || learned).slice(0, 128);
  if (proposed && !isPlaceholderTopicTitle(proposed, input.threadId)) {
    return proposed;
  }
  const current = input.current?.trim() ?? "";
  if (current && !isPlaceholderTopicTitle(current, input.threadId)) {
    return current;
  }
  return `تاپیک ${input.threadId}`;
}

export function forumTopicOptionLabel(input: {
  groupName: string;
  title: string;
  threadId: number;
}) {
  const group = input.groupName.trim() || "گروه";
  if (isPlaceholderTopicTitle(input.title, input.threadId)) {
    return `${group} — دسته بدون نام`;
  }
  return `${group} — ${input.title.trim()}`;
}
