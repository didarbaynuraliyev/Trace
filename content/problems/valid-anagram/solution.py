class Solution:
    def is_anagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
        count = [0] * 26
        for c in s:
            count[ord(c) - ord("a")] += 1
        for c in t:
            slot = ord(c) - ord("a")
            count[slot] -= 1
            if count[slot] < 0:
                return False
        return True
