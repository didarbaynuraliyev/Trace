class Solution:
    def group_anagrams(self, strs: list[str]) -> list[list[str]]:
        groups = {}
        for word in strs:
            count = [0] * 26
            for c in word:
                count[ord(c) - ord("a")] += 1
            groups.setdefault(tuple(count), []).append(word)
        return list(groups.values())
