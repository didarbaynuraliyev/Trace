class Solution {
    isAnagram(s: string, t: string): boolean {
        if (s.length !== t.length) {
            return false;
        }
        return [...s].sort().join("") === [...t].sort().join("");
    }
}
