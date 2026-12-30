# NextYear

**Rust finished in milliseconds. Sixty years later, we’re still on the first letter.**

[Русский](README.ru.md) · [Windows x64 installer](https://github.com/Mojarung/nextyear/releases/latest/download/NextYear-Setup.exe) · [Offline playground](https://github.com/Mojarung/nextyear/releases/latest/download/NextYear.html) · [Source ZIP](https://github.com/Mojarung/nextyear/releases/latest/download/NextYear.zip)

![NextYear printing the first letter of the Russian word for cheese. Sixty years later the spinner is still going.](docs/loading.gif)

A tiny bilingual programming language by **Mojarung**. Every ordinary instruction takes 63 seconds. Stretch a command or add a trailing exclamation mark and you pay another 63 seconds per extra character. This is the default speed.

```text
say "Hi!"
saaay "Hi!"
saaay "Hi!"!!
```

1 minute 3 seconds. 3 minutes 9 seconds. 5 minutes 15 seconds. Removing the exclamation mark inside the quotes saves you exactly zero seconds.

## The family photo

The camera is waiting for one complete line. Here's [family.nextyear](examples/family.nextyear).

```text
срочно "Сыр!"...
```

That's Russian for `say "Cheese!"...`. Run `nextyear family.nextyear` and the first letter arrives after 63 seconds. An ellipsis after a print expression adds **two billion seconds between characters**, about **63.4 years** per gap. The camera is fictional. The wait is real.

In a terminal, each step shows a spinner, the line number, a countdown and the expected local completion time for that step. The loader stays next to the first letter. Commands that ask for input show when the prompt will appear. Press Ctrl+C to cancel. Redirected stdout contains only program output.

## Race to last place

![Animated replay of three races. NextYear finishes last each time. Exact numbers below.](docs/race.gif)

| Task | Result | Rust | JavaScript | Python via uv | NextYear scheduled wait |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Euclid's GCD of 1071 and 462](benchmarks/gcd.nextyear) | 21 | 36.34 ms | 101.40 ms | 166.80 ms | **16 min 48 s** |
| [Factorial of 6](benchmarks/factorial.nextyear) | 720 | 31.91 ms | 104.92 ms | 178.19 ms | **16 min 48 s** |
| [Fibonacci F(8)](benchmarks/fibonacci.nextyear) | 21 | 36.63 ms | 107.46 ms | 187.06 ms | **30 min 27 s** |

The inputs and iterative algorithms match across all four languages. Rust, JavaScript and Python show the median of three fresh process runs on Windows x64. Wall time includes startup, printing and exit, including uv for Python. Rust was compiled ahead of time with `-O`.

**Where the 30 minutes and 27 seconds come from.** NextYear takes 29 steps for F(8). Three assignments, one loop entry, eight rounds of three commands, then one print. At 63 seconds per step the program requests 1,827 seconds of sleep. The runner checks the actual answer and totals the scheduled waits on a test clock. A real run also has process and timer overhead. The gold track in the GIF uses a compressed scale and folds back on itself.

[Raw measurements and versions](benchmarks/results.json) · [Rust](benchmarks/tasks.rs) · [JavaScript](benchmarks/tasks.js) · [Python](benchmarks/tasks.py) · [Runner](benchmarks/run.js)

## Pick a way to run it

- **Browser.** Download `NextYear.html` and open it locally. Load, edit, run and save a `.nextyear` file. Type responses right in the terminal. Works offline.
- **Windows x64.** Run `NextYear-Setup.exe`. The interpreter, Node.js, examples and editor install under `%LOCALAPPDATA%\Programs\Mojarung\NextYear`. You can skip the installer's 42-second pause. Open a new terminal if you kept the user PATH option enabled. Run the same installer again to open the editor or uninstall. New or modified files stay in place. The installer is unsigned.
- **Source.** With Node.js 22 or later, run `node cli.js program.nextyear`. No package dependencies. For a global command, run `npm install --global .` and keep the folder in place.

## A program you can use

Read two positive integers and find their greatest common divisor.

```text
say "First number?"
ask a
say "Second number?"
ask b
a = number(a)
b = number(b)
while b != 0
  r = a % b
  a = b
  b = r
...
say "GCD = " + a
```

Try the [calculator](examples/calculator.nextyear), [string reversal](examples/reverse.nextyear) or [FizzBuzz](examples/fizzbuzz.nextyear). Check syntax with `nextyear --check program.nextyear`. Use `nextyear -` for source on stdin. Interactive programs need a file.

| English | Russian | What it does |
| --- | --- | --- |
| `say x` | `срочно x` | Print a line |
| `ask name` | `спроси имя` | Read a line of text into a variable |
| `if x`, `else` | `если x`, `иначе` | Choose a branch |
| `while x` | `пока x` | Test before each iteration |
| `again 3` | `ещё 3` | Repeat three times |
| `...` | `...` | On a line of its own, close a block |
| `number(x)`, `text(x)` | `число(x)`, `текст(x)` | Convert between numbers and strings |
| `floor(x)` | `целое(x)` | Round down |
| `len(x)`, `at(x, 0)` | `длина(x)`, `символ(x, 0)` | Length and zero-based indexing by Unicode code point |
| `nextyear x` | `куранты x` | Legacy 0.1.0 command. Print at the next local New Year |

One instruction per line. Indentation is optional. Start a comment line with `#`. Variables are case-sensitive. Assign with `=`. Strings use JSON double quotes and escapes. Arithmetic supports parentheses and `+ - * / %`. Adding a string concatenates. Comparisons `== != < <= > >=` return 1 or 0. Zero and empty strings are false.

Source and individual strings are limited to 65,536 UTF-16 code units. An expression can have 256 tokens and blocks can nest 32 levels deep. Repeat counts range from 0 to 10,000. A while loop can run forever. Closing the process loses progress. Sleeping computers and background tabs can take even longer.

## Development

```sh
node --test
node bundle.js
node benchmarks/run.js
```

The benchmark needs rustc, uv and a local Python interpreter. It checks every answer and writes `dist/results.json`. Build the installer on Windows with `pwsh -File installer/build.ps1`. The script verifies the official Node.js ZIP against a pinned SHA-256. Pass a local ZIP with `-Runtime` for an offline build.

NextYear code is available under [0BSD](LICENSE). The installer includes [Node.js 26.15.1](https://nodejs.org/dist/v26.15.1/) and its license in `runtime/LICENSE`.
