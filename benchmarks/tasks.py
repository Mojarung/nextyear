import sys


def solve(task):
    if task == "factorial":
        n, f = 6, 1
        while n > 0:
            f *= n
            n -= 1
        return f
    if task == "gcd":
        a, b = 1071, 462
        while b != 0:
            r = a % b
            a = b
            b = r
        return a
    if task == "fibonacci":
        a, b = 0, 1
        for _ in range(8):
            c = a + b
            a = b
            b = c
        return a
    raise ValueError("Unknown task")


print(solve(sys.argv[1]))
