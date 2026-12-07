class Solution {
    longestConsecutive(nums: number[]): number {
        const values = new Set(nums);
        let longest = 0;
        for (const num of values) {
            let length = 1;
            while (values.has(num + length)) {
                length++;
            }
            longest = Math.max(longest, length);
        }
        return longest;
    }
}
