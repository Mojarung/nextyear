<p align="right">
  <a href="README.en.md"><img src="docs/en.svg" alt="English" width="116" height="32"></a>
</p>

![NextYear 0.4.0 · Mojarung · Команда «потом» выводит «Я уже выхожу» через 63 секунды. Анимация ускорена в 15 раз.](docs/loading.gif)

> «А давайте перепишем на Rust? Сэкономим пару миллисекунд».
>
> Допустим, переписали. Вот они, ваши две свободные миллисекунды. Какие планы?
>
> Мы бы сходили за чаем. А потом вернулись бы, посмотрели на полоску загрузки и поняли, что успеваем ещё и за печеньем.
>
> **NextYear — наш маленький протест против гонки за скоростью.** Мы дали каждой команде минуту на раздумья. Ещё три секунды заложили на печенье.
>
> *Команда Mojarung*

<p align="center">
  <a href="#скачать-nextyear-040"><strong>Скачать для Windows, Linux и macOS</strong></a>　·　
  <a href="https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear.html"><strong>Офлайн-редактор</strong></a>　·　
  <a href="docs/language.md">Справочник</a>　·　
  <a href="https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear.zip">Исходники</a>
</p>

## Семейное фото

*1:08 · Русская озвучка · В финале есть мат*

https://github.com/user-attachments/assets/127d723c-2438-420d-a372-2f5dbd498e27

## Первая программа за 63 секунды

NextYear — язык программирования с командами на русском и английском. Сохрани одну строку в `hello.nextyear` в кодировке UTF-8.

```nextyear
потом "Я уже выхожу"
```

**В браузере** открой скачанный `NextYear.html`, вставь строку в редактор и нажми **Запустить**. Всё работает без интернета.

**В Windows** запусти `NextYear-Setup.exe`, оставь галочку PATH и открой новый терминал в папке с файлом. Node.js уже в комплекте. Установщик без цифровой подписи. [Как обновиться с 0.2.0 или 0.3.0](docs/language.md#обновление).

```sh
nextyear --check hello.nextyear
nextyear hello.nextyear
```

Первая команда сразу проверит синтаксис. Вторая покажет, во сколько появится ответ. Остановить ожидание можно через **Ctrl+C**.

**Из исходников** на Linux, macOS и Windows нужен Node.js 22 или новее. Из корня проекта запусти `node cli.js examples/tomorrow.nextyear`.

## Скачать NextYear 0.4.0

| Система | Установщик с Node.js и примерами |
| --- | --- |
| Windows | [x64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-Setup.exe) |
| macOS | [Apple Silicon](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-macos-arm64.sh) · [Intel](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-macos-x64.sh) |
| Linux с glibc | [x64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-linux-x64.sh) · [ARM64](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/NextYear-linux-arm64.sh) |

На Linux и macOS открой терминал в папке загрузки и запусти `sh` с именем скачанного файла, например `sh NextYear-macos-arm64.sh`. Установка проходит без sudo и интернета. [Пошаговая инструкция](docs/language.md#linux-и-macos) · [Контрольные суммы](https://github.com/Mojarung/nextyear/releases/download/v0.4.0/SHA256SUMS.txt)

## Куда делись деньги

```nextyear
траты = [420, 890, 190]
траты = добавить(траты, 250)
потом "Итого " + сумма(траты)
```

Ответ **«Итого 1750»** появится через 3 минуты 9 секунд. За это время постарайся ничего больше не купить.

В 0.4.0 есть списки, словари, срезы, операции со строками и свои функции с рекурсией. Открой в редакторе [бюджет](examples/budget.nextyear), [подсчёт слов](examples/words.nextyear), [корзину магазина](examples/cart.nextyear) или [поиск простых чисел](examples/primes.nextyear).

## Планы на сегодня

```nextyear
пусть дел будет 3
повтори дел как n
  потом n + ". Начну завтра"
до завтра
```

```text
1. Начну завтра
2. Начну завтра
3. Начну завтра
```

На составление [этого списка](examples/tomorrow.nextyear) уйдёт **5 минут 15 секунд**. Один шаг на переменную, один на вход в цикл и три на вывод. `до завтра` просто закрывает блок.

| Код | Сколько ждать |
| --- | ---: |
| `потом "Готово!"` | 1 мин 03 с |
| `потооом "Готово!"` | 3 мин 09 с |
| `потооом "Готово!"!!` | 5 мин 15 с |
| `потом "ОК"...` | 63 с до «О» и ещё 63,4 года до «К» |

Каждый повтор буквы в команде и каждый `!` после кавычек добавляет 63 секунды. Внутри кавычек можно кричать бесплатно.

[Все команды и функции](docs/language.md) · [Калькулятор](examples/calculator.nextyear) · [Разворот строки](examples/reverse.nextyear) · [FizzBuzz](examples/fizzbuzz.nextyear)

## За полчаса до Фибоначчи

![Ускоренное сравнение трёх алгоритмов. Дорожка NextYear свёрнута в несколько рядов.](docs/race.gif)

| Задача | Ответ | Rust | JavaScript | Python с uv | NextYear, сумма пауз |
| --- | ---: | ---: | ---: | ---: | ---: |
| [НОД 1071 и 462](benchmarks/gcd.nextyear) | 21 | 36,34 мс | 101,40 мс | 166,80 мс | **16 мин 48 с** |
| [Факториал 6](benchmarks/factorial.nextyear) | 720 | 31,91 мс | 104,92 мс | 178,19 мс | **16 мин 48 с** |
| [Фибоначчи F(8)](benchmarks/fibonacci.nextyear) | 21 | 36,63 мс | 107,46 мс | 187,06 мс | **30 мин 27 с** |

**Откуда взялись 30 минут 27 секунд?** Интерпретатор выполняет 29 шагов для F(8). На тестовых часах мы проверили ответ и сложили все паузы. Получилось 29 × 63 = 1 827 секунд. При обычном запуске к ним добавится время работы самого процесса.

Для Rust, JavaScript и Python указана медиана трёх запусков на Windows x64 с учётом старта процесса, вывода и завершения. Python запускали через uv, Rust заранее собрали с `-O`. Входные данные и алгоритмы одинаковые. Масштаб времени на анимации сжат.

[Замеры и версии](benchmarks/results.json) · [Rust](benchmarks/tasks.rs) · [JavaScript](benchmarks/tasks.js) · [Python](benchmarks/tasks.py) · [Как повторить](docs/language.md#разработка)

---

**NextYear 0.4.0** · [Что изменилось](https://github.com/Mojarung/nextyear/releases/tag/v0.4.0) · [0BSD](LICENSE) · Mojarung
