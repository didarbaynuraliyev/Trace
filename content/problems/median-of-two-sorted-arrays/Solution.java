class Solution {
    public double findMedianSortedArrays(int[] nums1, int[] nums2) {
        if (nums1.length > nums2.length) {
            return findMedianSortedArrays(nums2, nums1);
        }
        int m = nums1.length;
        int n = nums2.length;
        int half = (m + n + 1) / 2;
        int lo = 0;
        int hi = m;
        while (lo <= hi) {
            int i = lo + (hi - lo) / 2;
            int j = half - i;
            int leftA = i > 0 ? nums1[i - 1] : Integer.MIN_VALUE;
            int rightA = i < m ? nums1[i] : Integer.MAX_VALUE;
            int leftB = j > 0 ? nums2[j - 1] : Integer.MIN_VALUE;
            int rightB = j < n ? nums2[j] : Integer.MAX_VALUE;
            if (leftA > rightB) {
                hi = i - 1;
            } else if (leftB > rightA) {
                lo = i + 1;
            } else {
                return median(Math.max(leftA, leftB), Math.min(rightA, rightB), m + n);
            }
        }
        return 0;
    }

    private double median(int leftMax, int rightMin, int total) {
        if (total % 2 == 1) {
            return leftMax;
        }
        return (leftMax + rightMin) / 2.0;
    }
}
