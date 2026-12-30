# NextYear

**Start in 2026. Finish in 2027.**

[Русский](README.ru.md) · [Download the offline playground](https://github.com/verikirill/nextyear/releases/latest/download/NextYear.html) · [Download the source](https://github.com/verikirill/nextyear/releases/latest/download/NextYear.zip)

A tiny programming language with a very patient interpreter. Every ordinary instruction takes a second. If you sound impatient, it takes longer.

```text
# 1 second
say "Hi!"
# 3 seconds
saaay "Hi!"
# 5 seconds
saaay "Hi!"!!
```

The `--fast` flag makes everything twice as slow.

## Run it

Open **NextYear.html** from the release in your browser. The editor runs offline and can save your program as a UTF-8 `.nextyear` file. No account or build required.

For the terminal, install Node.js 22 or newer and extract **NextYear.zip**. Run these commands in the extracted folder.

```sh
node cli.js program.nextyear
node cli.js --fast program.nextyear
node cli.js --check examples/family.nextyear
```

To add the `nextyear` command, run `npm install --global .` in the same folder and keep the folder in place.

```sh
nextyear program.nextyear
```

Use `-` to read standard input, `--check` to validate syntax only, and Ctrl+C to stop. Output goes to stdout. Errors and the New Year reminder go to stderr.

## The whole language

```text
# A countdown
n = 3
again n
  say n
  n = n - 1
...
if n == 0
  saaay "Happy New Year!"
...
```

| English | Russian | Behavior |
| --- | --- | --- |
| `say "Hi!"` | `срочно "Привет!"` | Print one line |
| `n = 3` | `счёт = 3` | Set a variable |
| `again n` | `ещё счёт` | Evaluate the count once, then repeat the block |
| `if n > 0` | `если счёт > 0` | Run the block for a nonzero number or nonempty string |
| `...` | `...` | End a block, no delay |
| `nextyear "Hi!"` | `куранты "Привет!"` | Print on the next January 1 at local midnight |

- One instruction per line. Indentation is optional. A line starting with `#` is a comment. Names are case-sensitive. Commands ignore case.
- Use decimal numbers and double-quoted strings with JSON escapes. Arithmetic supports `+ - * / %` and parentheses. Adding a string joins text. Comparisons `== != < <= > >=` yield 1 or 0.
- Assignments, prints and block headers each cost one second when executed. Repeat a letter **in a command** or add a trailing `!` outside quotes to spend another second. Stretching a variable name makes a different variable.
- The special `nextyear` instruction replaces the base second with a wait for the next local New Year. Extra letters and bangs add time after midnight. With `--fast` it targets the January after that and doubles extra delays.
- Keep the tab or process open. Sleeping devices, throttled tabs and clock changes can delay the result. No busy waiting, background service or persistent alarm.
- Each run has fresh variables. Source and string values have a 65,536 UTF-16 code unit limit. Expressions support up to 256 tokens, blocks 32 levels, and loops 0–10,000 iterations. Numbers use JavaScript floating point.

## A very unfair race

[The Rust program](examples/race.rs) prints `Hello, world!` right away. [NextYear](examples/race.nextyear) explicitly waits for January. The two programs do different jobs, so the timing tells you nothing about Rust performance.

```sh
rustc -O examples/race.rs -o race
./race
node cli.js examples/race.nextyear
```

On Windows run `.\race.exe`. Rust is optional. The [photo booth cue](examples/family.nextyear) only prints text and never accesses a camera. Try [the twelve-second rehearsal](examples/rehearsal.nextyear) any day of the year.

## Develop

The browser and CLI share [engine.js](engine.js). No third-party dependencies. Run `node --test` for the tests and `node bundle.js` to create `dist/NextYear.html`. The unbundled `index.html` works directly in a browser too.

[0BSD](LICENSE)
