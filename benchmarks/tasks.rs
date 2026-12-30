use std::{env, hint::black_box};

fn main() {
    let n = match env::args().nth(1).as_deref() {
        Some("factorial") => {
            let (mut n, mut f) = black_box((6, 1));
            while n > 0 {
                f *= n;
                n -= 1;
            }
            f
        }
        Some("gcd") => {
            let (mut a, mut b) = black_box((1071, 462));
            while b != 0 {
                let r = a % b;
                a = b;
                b = r;
            }
            a
        }
        Some("fibonacci") => {
            let (mut a, mut b) = black_box((0, 1));
            for _ in 0..8 {
                let c = a + b;
                a = b;
                b = c;
            }
            a
        }
        _ => panic!("Unknown task"),
    };
    println!("{}", n);
}
