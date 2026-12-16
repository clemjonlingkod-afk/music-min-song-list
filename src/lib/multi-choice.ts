const separator = " | ";

export function parseMultiChoice(value: string, options: readonly string[]) {
  const parts = value ? value.split(separator) : [];
  const selected: string[] = [];

  while (parts.length > 0 && options.includes(parts[0])) {
    selected.push(parts[0]);
    parts.shift();
  }

  return { selected, custom: parts.join(separator) };
}

export function formatMultiChoice(selected: readonly string[], custom: string) {
  return [...selected, ...(custom ? [custom] : [])].join(separator);
}
