<p align="right">
  <a href="README.md"><img src="docs/ru.svg" alt="Русский" width="116" height="32"></a>
</p>

![NextYear 0.4.0 · Mojarung · The later command prints “On my way” after 63 seconds. Replay at 15× speed.](docs/loading-en.gif)

> “We could rewrite it in Rust. Save a couple of milliseconds.”
>
> All right, say we did. You've got two milliseconds to yourself. Any plans?
>
> We'd put the kettle on. Then we'd come back, glance at the progress bar and realise there's time to go back for biscuits.
>
> **NextYear is our little protest against the race for speed.** Every instruction gets a minute to think. The extra three seconds are for biscuits.
>
> *The Mojarung team*

<p align="center">
  <a href="#download-nextyear-040"><strong>Download for Windows, Linux and macOS</strong></a>　·　
  <a href="https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear.html"><strong>Offline editor</strong></a>　·　
  <a href="docs/language.en.md">Language guide</a>　·　
  <a href="https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear.zip">Source ZIP</a>
</p>

## The family photo

*1:08 · English audio and captions*

https://github.com/user-attachments/assets/cac0827a-522c-4fd6-9d60-62c31b396449

## Your first program in 63 seconds

NextYear is a programming language with English and Russian keywords. Save this line as `hello.nextyear` in UTF-8.

```nextyear
later "On my way"
```

**In a browser**, open the downloaded `NextYear.html`, paste the line and click **Run**. The editor works offline.

**On Windows**, run `NextYear-Setup.exe`, leave the PATH box checked and open a new terminal in the folder containing your file. The installer includes Node.js and is unsigned. [Upgrading from 0.2.0 or 0.3.0](docs/language.en.md#upgrading).

```sh
nextyear --check hello.nextyear
nextyear hello.nextyear
```

The first command checks syntax immediately. The second shows when to expect the output. Press **Ctrl+C** to cancel.

**From source** on Linux, macOS or Windows, use Node.js 22 or later. Run `node cli.js examples/tomorrow.en.nextyear` from the project root.

## Download NextYear 0.4.0

| System | Installer with Node.js and examples |
| --- | --- |
| Windows | [x64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-Setup.exe) |
| macOS | [Apple Silicon](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-macos-arm64.sh) · [Intel](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-macos-x64.sh) |
| Linux with glibc | [x64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-linux-x64.sh) · [ARM64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-linux-arm64.sh) |

On Linux and macOS, open a terminal in your downloads folder and run `sh` with the downloaded filename, for example `sh NextYear-macos-arm64.sh`. Installation works offline without sudo. [Step-by-step guide](docs/language.en.md#linux-and-macos) · [Checksums](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/SHA256SUMS.txt)

## Where did the money go?

```nextyear
expenses = [420, 890, 190]
expenses = append(expenses, 250)
later "Total " + sum(expenses)
```

You'll see **“Total 1750”** in 3 minutes and 9 seconds. Try not to buy anything else in the meantime.

Version 0.4.0 adds lists, dictionaries, slices, string operations and user-defined functions with recursion. Try the [budget](examples/budget.nextyear), [word counter](examples/words.nextyear), [shopping cart](examples/cart.nextyear) or [prime finder](examples/primes.nextyear) in the editor.

## Today's to-do list

```nextyear
let tasks be 3
repeat tasks as n
  later n + ". Tomorrow."
done
```

```text
1. Tomorrow.
2. Tomorrow.
3. Tomorrow.
```

[This list](examples/tomorrow.en.nextyear) takes **5 minutes and 15 seconds**. One step to set the variable, one to enter the loop and three to print the lines. `done` closes the block for free.

| Code | Time to wait |
| --- | ---: |
| `later "Done!"` | 1 min 03 s |
| `laaater "Done!"` | 3 min 09 s |
| `laaater "Done!"!!` | 5 min 15 s |
| `later "OK"...` | 63 s for O, then 63.4 years for K |

Each extra letter in a command and each `!` after the quotes adds 63 seconds. Inside the quotes you can shout for free.

[Commands and functions](docs/language.en.md) · [Calculator](examples/calculator.nextyear) · [Reverse a string](examples/reverse.nextyear) · [FizzBuzz](examples/fizzbuzz.nextyear)

## Half an hour to Fibonacci

![Compressed replay of three algorithms. The NextYear track folds back on itself to fit.](docs/race.gif)

| Task | Result | Rust | JavaScript | Python via uv | NextYear scheduled wait |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Euclid's GCD of 1071 and 462](benchmarks/gcd.nextyear) | 21 | 36.34 ms | 101.40 ms | 166.80 ms | **16 min 48 s** |
| [Factorial of 6](benchmarks/factorial.nextyear) | 720 | 31.91 ms | 104.92 ms | 178.19 ms | **16 min 48 s** |
| [Fibonacci F(8)](benchmarks/fibonacci.nextyear) | 21 | 36.63 ms | 107.46 ms | 187.06 ms | **30 min 27 s** |

**Where do the 30 minutes and 27 seconds come from?** F(8) takes 29 steps. We checked the answer and added up the delays on a test clock. That's 29 × 63 = 1,827 seconds. A real run also takes time to start the process and execute the code.

Rust, JavaScript and Python times are medians of three fresh process runs on Windows x64, including startup, output and exit. Python ran through uv. We compiled Rust ahead of time with `-O`. All four implementations use the same inputs and algorithms. The animation compresses time.

[Measurements and versions](benchmarks/results.json) · [Rust](benchmarks/tasks.rs) · [JavaScript](benchmarks/tasks.js) · [Python](benchmarks/tasks.py) · [Reproduce the results](docs/language.en.md#development)

---

**NextYear 0.4.0** · [Release notes](https://github.com/Mojarung/nextyear/releases/tag/v0.4.0) · [0BSD](LICENSE) · Mojarung
