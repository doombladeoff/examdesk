export function tokenize(query: string) {
    return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

/** Каждое слово запроса должно встретиться где-то в строке. */
export function matchesTokens(haystack: string, tokens: string[]) {
    const text = haystack.toLowerCase();
    return tokens.every(t => text.includes(t));
}
