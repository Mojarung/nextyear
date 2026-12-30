[← NextYear](../README.en.md) · [Русский](language.md) · **English**

# NextYear 0.3.0 language guide

English and Russian commands can share a file. Programs written for 0.2.0 still work. Use the 0.3.0 interpreter or editor for the new syntax.

## Running a program

Save the source as UTF-8 with a `.nextyear` extension. Open a terminal in the folder containing the file.

| Command | What it does |
| --- | --- |
| `nextyear --version` | Print the installed version |
| `nextyear --check hello.nextyear` | Parse the whole file without running it or waiting |
| `nextyear hello.nextyear` | Run the program |
| `nextyear -` | Read the source from standard input |

Pass a filename if the program needs interactive input. The terminal shows the line number, countdown and expected local completion time of the **current instruction**. For `ask`, this is when the prompt will appear. Progress goes to interactive stderr. Redirecting stdout captures only program output.

Press **Ctrl+C** to cancel. In the editor, click **Stop** or use **Ctrl+Enter** to start and stop. Use the buttons above the code to open a local file and download an edited copy. Save your changes before closing the page. A new run starts the wait from scratch.

## Upgrading

On Windows x64, run the [0.3.0 installer](https://github.com/Mojarung/nextyear/releases/download/v0.3.0/NextYear-Setup.exe). It installs the editor, examples and interpreter in `%LOCALAPPDATA%\Programs\Mojarung\NextYear`. On a fresh install you can add `nextyear` to your user PATH. Open a new terminal to pick up the change. You can skip the installer's 42-second countdown.

If you have 0.2.0 installed, close any running programs and click **Update**. The installer keeps the entire old folder, including your files, next to the new one under the name `NextYear-0.2.0`. The new version uses the original path and keeps your PATH settings. If the backup folder already exists, move it elsewhere and reopen setup.

To uninstall 0.3.0, reopen its installer and choose **Uninstall NextYear**. New and modified files stay on disk. For the standalone editor, just download the [new HTML file](https://github.com/Mojarung/nextyear/releases/download/v0.3.0/NextYear.html).

## Syntax

Write one instruction per line. Indentation is optional. Start a comment line with `#`, optionally preceded by spaces. Inline comments are unsupported. Variable names start with a letter or `_` and can contain digits after the first character. Variable and function names are case-sensitive.

```nextyear
# Tea for four
let guests be 4
let biscuits be 11
later "Each guest gets " + floor(biscuits / guests)
if biscuits % guests != 0
  later "The programmer gets " + (biscuits % guests) + " extra"
else
  later "Everyone gets the same share"
done
```

| English | Русский | Meaning |
| --- | --- | --- |
| `let n be 3` | `пусть n будет 3` | Set or change a variable. Short form — `n = 3` |
| `later x` | `потом x` | Print the value followed by a newline |
| `ask name` | `спроси имя` | Read one line of text into a variable |
| `if x`, `else` | `если x`, `иначе` | Pick a branch. The second branch is optional |
| `repeat 3` | `повтори 3` | Run a block three times |
| `repeat n as i` | `повтори n как i` | Count from 1 through n |
| `while x` | `пока x` | Check the condition before each iteration |
| `done` | `до завтра` | Close the innermost open block |

The repeat count is evaluated once. Zero skips the body. The counter gets a fresh number at the start of each iteration. A previous value under the same name is restored when the loop ends. A new counter goes out of scope. Other variables keep their values.

### Input and loops

This program finds the greatest common divisor of two positive integers. Enter `1071`, then `462`. The answer is `21`.

```nextyear
ask a
ask b
a = number(a)
b = number(b)
while b != 0
  r = a % b
  a = b
  b = r
done
later a
```

### Values and functions

Use a decimal point for fractions. Strings use double quotes and JSON escapes. The operators `* / %` bind more tightly than `+ -`. Parentheses and unary minus work as usual. If either operand is a string, `+` joins text. The other arithmetic operators require numbers.

Comparisons return 1 or 0. Equality and inequality (`==`, `!=`) check types, so `"3" == 3` returns 0. Use `< <= > >=` to compare numbers. Zero and the empty string are false in conditions.

| Function | Русский | Result |
| --- | --- | --- |
| `number("42")` | `число("42")` | The number 42 |
| `text(42)` | `текст(42)` | The string `"42"` |
| `floor(-1.2)` | `целое(-1.2)` | −2, rounded down |
| `len("🐌a")` | `длина("🐌a")` | 2 Unicode code points |
| `at("🐌a", 0)` | `символ("🐌a", 0)` | 🐌, counting from zero |

## Timing

An ordinary step takes 63 seconds. A `repeat` header costs one step for the entire loop. An `if` condition and each `while` check, including the final false check, cost one step each. Function calls inside expressions, `else`, block endings and comments add no steps.

```nextyear
later "Done!"
laaater "Done!"!!
later "OK"...
```

1. The first line waits 63 seconds. The exclamation mark inside the quotes is part of the output.
2. The second has two extra letters and two exclamation marks outside the quotes. Five steps at 63 seconds each add up to 315 seconds.
3. An ellipsis after a print expression selects character-by-character output. After the usual delay, each gap between Unicode code points lasts 2,000,000,000 seconds, about 63.4 years.

**Compatibility.** `say` and `срочно` work like `later`. The older forms `again`, `ещё` and `еще` work like `repeat`. A standalone `...` closes a block. The commands `nextyear x` and `куранты x` replace the base wait with a wait until the next local New Year's midnight. Stretching letters in the first command word and adding trailing `!` characters add the usual delays.

Background tabs and computer sleep can extend the wait. There is no speed switch.

## Errors and limits

Syntax errors are reported before the first step. Division by zero, an unknown variable, invalid input or a string index out of bounds produce a runtime error with a line number.

Source files and individual input lines are limited to 65,536 UTF-16 code units. An expression can have up to 256 tokens and blocks can nest up to 32 levels deep. Repeat counts must be integers between 0 and 10,000. A `while` loop can run forever.

## Development

Run these commands from the [project root](../README.en.md) with Node.js 22 or later. The interpreter has no third-party package dependencies.

```sh
node --test
node bundle.js
node benchmarks/run.js
```

The build produces `dist/NextYear.html`. The [benchmark runner](../benchmarks/run.js) needs rustc, uv and a local Python installation. It writes `dist/results.json`, checks each answer and totals NextYear's scheduled delays on a test clock. The [published results](../benchmarks/results.json) live separately.

On Windows, build setup with `pwsh -File installer/build.ps1`. The script checks the Node.js archive's SHA-256. Pass `-Runtime` with a local ZIP path to build offline. NextYear uses [0BSD](../LICENSE). The installer includes [Node.js 26.15.1](https://nodejs.org/dist/v26.15.1/) with its own license in `runtime/LICENSE`.
