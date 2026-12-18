// not localeCompare, so the output doesn't depend on the machine's locale
export function compareCodePoints(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

export function pascalCase(word: string): string {
    return word
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}

export function camelCase(word: string): string {
    const pascal = pascalCase(word);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

// ex: "send.recipient.accepted" => "SEND_RECIPIENT_ACCEPTED", "5m" => "_5M"
export function enumKey(value: string): string {
    const key = value.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    return /^[0-9]/.test(key) ? `_${key}` : key;
}

export function endpointDocText(summary: string | null, description: string | null): string[] {
    const lines: string[] = [];
    const trimmedSummary = summary?.trim();
    const trimmedDescription = description?.trim();

    if (trimmedSummary) {
        lines.push(...trimmedSummary.split(/\r?\n/), '');
    }
    if (trimmedDescription && trimmedDescription !== trimmedSummary) {
        lines.push(...trimmedDescription.split(/\r?\n/), '');
    }

    return lines.map(line => line.replaceAll('*/', '*\\/').trimEnd());
}
