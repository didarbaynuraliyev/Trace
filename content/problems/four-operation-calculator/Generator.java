class Generator {
    private static final long CEILING = 1_000_000_000L;

    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("expression", sumsOnly(rnd, 200_000)));
        tests.add(Map.of("expression", mixed(rnd, 200_000)));
        return tests;
    }

    private static String mixed(Random rnd, int length) {
        StringBuilder expression = new StringBuilder();
        long total = appendTerm(rnd, expression);
        while (expression.length() < length) {
            boolean add = total < 0 || total < CEILING && rnd.nextBoolean();
            expression.append(add ? " + " : " - ");
            long term = appendTerm(rnd, expression);
            total += add ? term : -term;
        }
        return expression.toString();
    }

    private static long appendTerm(Random rnd, StringBuilder expression) {
        long value = rnd.nextInt(1000);
        expression.append(value);
        int factors = rnd.nextInt(3);
        for (int k = 0; k < factors; k++) {
            int number = 1 + rnd.nextInt(99);
            boolean multiply = rnd.nextBoolean();
            expression.append(multiply ? " * " : " / ").append(number);
            value = multiply ? value * number : value / number;
        }
        return value;
    }

    private static String sumsOnly(Random rnd, int length) {
        StringBuilder expression = new StringBuilder();
        long total = rnd.nextInt(100);
        expression.append(total);
        while (expression.length() < length) {
            boolean add = total < 0 || total < CEILING && rnd.nextBoolean();
            int number = rnd.nextInt(100);
            expression.append(add ? '+' : '-').append(number);
            total += add ? number : -number;
        }
        return expression.toString();
    }
}
