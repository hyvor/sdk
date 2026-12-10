export function pascalCase(word: string): string {
    return word
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}

// ex: "api_key" => "apiKey" - used by the TS generator for property names
// (group tags are snake_case in the OpenAPI specs; TS convention is camelCase).
export function camelCase(word: string): string {
    const pascal = pascalCase(word);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

// ex: "send.recipient.accepted" => "SEND_RECIPIENT_ACCEPTED" - PHP and TS enum
// case names can't contain dots.
export function enumKey(value: string): string {
    return value.toUpperCase().replace(/\./g, '_');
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
