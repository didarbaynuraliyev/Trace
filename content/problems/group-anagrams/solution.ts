class Solution {
    groupAnagrams(strs: string[]): string[][] {
        const groups = new Map<string, string[]>();
        const a = "a".charCodeAt(0);
        for (const word of strs) {
            const count = new Array<number>(26).fill(0);
            for (let i = 0; i < word.length; i++) {
                count[word.charCodeAt(i) - a]++;
            }
            const key = count.join(",");
            const group = groups.get(key);
            if (group === undefined) {
                groups.set(key, [word]);
            } else {
                group.push(word);
            }
        }
        return [...groups.values()];
    }
}
