# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/hitomiinaraa/iban-validator-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/hitomiinaraa/iban-validator-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty at
https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

## What it does

The program reads the single `.in` file handed to it and answers
every line in order, blank lines included. Spaces are ignored and
letter case does not matter. A line whose first two kept characters
are not both plain A-Z letters is answered `XX INVALID`. Otherwise
those two letters name the answer, and the line counts as valid when
it holds 15 to 34 characters, two letters followed by two digits and
then only letters or digits, and the usual IBAN checksum comes out
to 1 modulo 97 once the first four characters are moved to the end
and each letter is read as a two-digit number from 10 to 35. No list
of real country codes is consulted, so an invented prefix can pass.

## How it stays quick

There is no string handling in the hot path at all. The input is read
once as bytes and walked a single time. A 256-entry table classifies
each byte (digit, letter with case folded, or anything else), spaces
are skipped on sight, and every character from the fifth kept one
onward is folded into a running remainder immediately, reduced
modulo 97 only when it grows large. The first four kept characters
wait in a tiny array and are folded in behind the tail when the line
ends, which performs the checksum rotation without moving any data.
Answers are written as bytes into a preallocated buffer and flushed
with one write at the end, so a hundred thousand lines cost no
per-line allocation.

## Running it

With Node 22 or newer:

```
node main.ts
```

It reads the only `.in` file in `/input` (or in the directory named
by `MAKEFUN_INPUT_DIR`) and writes the matching `.out` file to
`/output` (or `MAKEFUN_OUTPUT_DIR`). For example, the three lines
`GB82 WEST 1234 5698 7654 32`, `DE89 3704 0044 0532 0130 01` and
`12345` are answered `GB VALID`, `DE INVALID` and `XX INVALID`.
