class Solution {
    isAnagram(s: string, t: string): boolean {
        if (s.length !== t.length) {
            return false;
        }
        const count = new Array<number>(26).fill(0);
        const a = "a".charCodeAt(0);
        for (let i = 0; i < s.length; i++) {
            count[s.charCodeAt(i) - a]++;
        }
        for (let i = 0; i < t.length; i++) {
            const slot = t.charCodeAt(i) - a;
            count[slot]--;
            if (count[slot] < 0) {
                return false;
            }
        }
        return true;
    }
}
