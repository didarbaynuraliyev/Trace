class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int[] nums = numbers(rnd, 40, 25);
        int total = Arrays.stream(nums).sum();
        tests.add(Map.of("nums", nums, "target", total - 1 - 2 * rnd.nextInt(5)));
        nums = numbers(rnd, 40, 25);
        total = Arrays.stream(nums).sum();
        int target;
        long answer;
        do {
            target = total - 2 * (10 + rnd.nextInt(60));
            answer = count(nums, target);
        } while (answer == 0 || answer > Integer.MAX_VALUE);
        tests.add(Map.of("nums", nums, "target", target));
        return tests;
    }

    private static int[] numbers(Random rnd, int n, int max) {
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = 1 + rnd.nextInt(max);
        }
        return nums;
    }

    private static long count(int[] nums, int target) {
        int total = Arrays.stream(nums).sum();
        long[] ways = new long[2 * total + 1];
        ways[total] = 1;
        for (int num : nums) {
            long[] next = new long[2 * total + 1];
            for (int s = 0; s < ways.length; s++) {
                if (ways[s] == 0) {
                    continue;
                }
                next[s + num] += ways[s];
                next[s - num] += ways[s];
            }
            ways = next;
        }
        return ways[target + total];
    }
}
