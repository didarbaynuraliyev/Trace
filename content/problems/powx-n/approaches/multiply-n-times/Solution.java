class Solution {
    public double myPow(double x, int n) {
        long exponent = n;
        if (exponent < 0) {
            x = 1 / x;
            exponent = -exponent;
        }
        double result = 1;
        for (long i = 0; i < exponent; i++) {
            result *= x;
        }
        return result;
    }
}
