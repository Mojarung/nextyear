[← NextYear](../README.en.md) · [Русский](language.md) · **English**

# NextYear 0.4.0 language guide

English and Russian commands can share a file. Programs written for 0.2.0 and 0.3.0 still work. Use the 0.4.0 interpreter or editor for the new syntax.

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

On Windows x64, run the [0.4.0 installer](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-Setup.exe). It installs the editor, examples and interpreter in `%LOCALAPPDATA%\Programs\Mojarung\NextYear`. On a fresh install you can add `nextyear` to your user PATH. Open a new terminal to pick up the change. You can skip the installer's 42-second countdown.

If you have 0.2.0 or 0.3.0 installed, close any running programs and click **Update**. The installer keeps the entire old folder, including your files, next to the new one under the name `NextYear-0.2.0` or `NextYear-0.3.0`. The new version uses the original path and keeps your PATH settings. If the backup folder already exists, move it elsewhere and reopen setup.

To uninstall 0.4.0, reopen its installer and choose **Uninstall NextYear**. New and modified files stay on disk. For the standalone editor, just download the [new HTML file](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear.html).

## Linux and macOS

Run `uname -sm` in a terminal. Pick one file from the [release](https://github.com/Mojarung/nextyear/releases/tag/v0.4.0) and run the matching command in your downloads folder.

| `uname -sm` | Command |
| --- | --- |
| `Linux x86_64` | `sh NextYear-linux-x64.sh` |
| `Linux aarch64` | `sh NextYear-linux-arm64.sh` |
| `Darwin arm64` | `sh NextYear-macos-arm64.sh` |
| `Darwin x86_64` | `sh NextYear-macos-x64.sh` |

Each file includes Node.js, the editor and examples. Linux requires glibc and [libatomic](https://github.com/nodejs/node/blob/v26.15.1/BUILDING.md). If `libatomic.so.1` is missing, install `libatomic1` or `libatomic` from your distribution. The macOS shell installer is unsigned and has no Apple notarization. You do not need a separate Node.js installation.

Setup checks the platform and archive checksum. After 42 seconds it creates `~/.local/share/nextyear/0.4.0` and the link `~/.local/bin/nextyear`. It leaves existing paths and shell profiles alone. In the current terminal run

```sh
export PATH="$HOME/.local/bin:$PATH"
nextyear --version
nextyear --check "$HOME/.local/share/nextyear/0.4.0/app/examples/budget.nextyear"
```

For future sessions add the export line to `~/.zshrc` or `~/.bashrc`. The editor is in `app/NextYear.html`. To uninstall, save your files first, then remove only this version's link and directory.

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

An ordinary step takes 63 seconds. A `repeat` header costs one step for the entire loop. An `if` condition and each `while` check, including the final false check, cost one step each. Built-in calls inside expressions, `else`, block endings and comments add no steps.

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

## Lists, strings and dictionaries

```nextyear
cart = [{"price": 120, "qty": 2}, {"price": 50, "qty": 1}]
cart[0]["qty"] += 1
total = 0
for item in cart
  total += item["price"] * item["qty"]
done
later total
```

The answer is 410. On the last iteration, `item` is the dictionary with the price of 50. A `for x in a` loop takes a snapshot of the list items, string characters or dictionary keys. It restores any previous value of `x` on exit. Use `continue` to skip to the next iteration or `break` to leave the nearest loop.

Indices start at zero. `a[-1]` retrieves the last item. `slice(a, 1, 4)` takes items 1, 2 and 3. When assigning to an index, write the first bracket immediately after the variable name. Dictionary keys are strings. The assignment `d["tea"] = 2` creates or updates a key. Use `get(d, "tea", 0)` to specify a fallback. Reading a missing key with brackets raises an error.

Lists and dictionaries have value semantics. After `b = a`, changing `b[0]` leaves `a` intact. Functions return new collections. Write `a = append(a, 7)` to keep the result. The `+` operator concatenates lists. Strings are immutable and `"ha" * 3` gives `"hahaha"`.

| English | Русский | Result |
| --- | --- | --- |
| `range(1, 6, 2)` | `диапазон(1, 6, 2)` | `[1,3,5]`. The end is exclusive. Start defaults to 0 and step to 1. Use a negative step to count down |
| `len(a)`, `slice(a, i, j)` | `длина(a)`, `срез(a, i, j)` | Collection size or part of a list or string. Omit j to slice to the end |
| `append(a, x)`, `insert(a, i, x)` | `добавить(a, x)`, `вставить(a, i, x)` | New list with x at the end or before index i |
| `remove(a, i)` | `удалить(a, i)` | Copy without the item at index or key i |
| `sort(a)`, `reverse(a)` | `сортировать(a)`, `обратить(a)` | Sort numbers or strings in ascending order. Reverse a list or string |
| `keys(d)`, `values(d)` | `ключи(d)`, `значения(d)` | Lists of keys and values |
| `get(d, k, v)` | `взять(d, k, v)` | Value at key k or fallback v |
| `contains(a, x)` | `содержит(a, x)` | 1 if an item, substring or key is present, otherwise 0 |
| `find(a, x)`, `count(a, x)` | `найти(a, x)`, `количество(a, x)` | First index or −1, number of non-overlapping occurrences |
| `split(s, " ")`, `join(a, ", ")` | `разбить(s, " ")`, `соединить(a, ", ")` | Split a string or join a list using a separator. Splitting on an empty separator gives Unicode code points |
| `lower(s)`, `upper(s)`, `trim(s)` | `низ(s)`, `верх(s)`, `обрезать(s)` | Lowercase, uppercase or remove surrounding whitespace |
| `replace(s, x, y)` | `заменить(s, x, y)` | Replace all occurrences of the nonempty string x with y |

## Math and logic

`**` raises a number to a power. `2 ** 3 ** 2` gives 512. The shorthand assignments `+= -= *= /= %=` work on indexed items too. Equality compares lists and dictionaries by content. The names `true` and `false` stand for 1 and 0. The operators `not`, `and`, `or` also work as `не`, `и`, `или` or `!`, `&&`, `||`. The condition `n != 0 and 10 / n > 2` skips division when n is zero.

| English | Русский | Meaning |
| --- | --- | --- |
| `abs(x)`, `sqrt(x)` | `модуль(x)`, `корень(x)` | Absolute value and square root |
| `ceil(x)`, `round(x, n)` | `вверх(x)`, `округлить(x, n)` | Round up or round to n decimal places, from 0 to 15. Omit n for the nearest integer |
| `sum(a)`, `avg(a)` | `сумма(a)`, `среднее(a)` | Sum or mean of a list of numbers |
| `min(a)`, `max(2, 5)` | `минимум(a)`, `максимум(2, 5)` | Minimum or maximum of a nonempty list or several numbers |

## Defining functions

```nextyear
function factorial(n)
  if n <= 1
    return 1
  done
  return n * factorial(n - 1)
done
later factorial(5)
```

The result is 120. Declare functions at the top level. Calls can appear before definitions. Functions see the global values at call time. Parameters and assignments are local. Every path must reach a `return`. Up to 64 calls can be active at once.

Declarations are free. Statements inside functions, including `return`, take their usual time. A `for` header costs one step. Built-in calls add no extra steps. Collections have a limit of 10,000 entries and 32 nesting levels. A value takes up to 65,536 UTF-16 code units including collection punctuation.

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

For Linux and macOS installers, download the four `.tar.gz` files for `linux` and `darwin` on `x64` and `arm64` from the same Node.js release. Run `node installer/build-unix.js DIRECTORY` with their folder path. You need `tar`. The script verifies SHA-256 and writes four `.sh` files to `dist/`.
