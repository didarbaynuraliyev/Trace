from collections import Counter


def take(balancer, count):
    return [balancer.next().id for _ in range(count)]


def count(balancer, calls):
    return dict(sorted(Counter(take(balancer, calls)).items()))
