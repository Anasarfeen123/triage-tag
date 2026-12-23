<div align="center">

# Triage Tag

A symptom checker that looks for emergency signs, lets you point to where it hurts, and says how soon to see a doctor.

[![Open the checker](https://img.shields.io/badge/Open%20the%20checker-a84b00?style=for-the-badge)](https://symptom-checker-five.vercel.app)

[![Tests](https://github.com/Anasarfeen123/triage-tag/actions/workflows/test.yml/badge.svg)](https://github.com/Anasarfeen123/triage-tag/actions/workflows/test.yml) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

</div>

> [!CAUTION]
> ## This is not medical advice
> **This is a student project, not a doctor, and no medical professional has reviewed it.** It can be wrong, and it can miss something serious.
>
> - **Don't** use it to diagnose yourself or anyone else.
> - **Don't** start, stop or change any medicine because of it.
> - **Don't** put off seeing a doctor because of what it says.
>
> **In an emergency in India, call 112.** Elsewhere, call your local emergency number.

![Choosing symptoms: a triage tag on the left fills in with the answers, beside a labelled body map and a list of symptoms](docs/symptoms.png)

## What it does

1. **Rules out an emergency** before asking anything else.
2. **Asks what's wrong.** Tap the body or search 108 symptoms and background questions. Age, pregnancy and how long it has lasted all count.
3. **Says how soon to get help:** now, today, in the next few days, or look after it at home. It gives the reason and usually links to the health service page behind it.
4. **Lists conditions that share those symptoms**, and which ones they share. There are no percentages, because the data can't support them.

Answers never leave the device. There's no server, account or tracking.

## How it decides

**How urgent it is** comes from a list of rules in [`public/engine.js`](public/engine.js), based on advice from the [NHS](https://www.nhs.uk) and [WHO](https://www.who.int). For example, chest pain with sweating means "get help now". The rules always win: when one says it's an emergency, no conditions are listed. "Look after it at home" only appears when every symptom is usually mild.

**Which conditions to list** is learned from [`data/symptoms.csv`](data/symptoms.csv), which covers 36 conditions. Each symptom counts for more when few conditions share it.

That data is thin. It has 6,000 rows, but only 376 different cases. Tested on cases it hadn't seen:

| Given | Closest match is right | Right one is in the list |
|---|---|---|
| All of a case's symptoms | 70% | 79% |
| Only three of them | 63% | 79% |

Real people are messier than this data, so expect it to do worse in practice.

## Running it

There's nothing to install. You need Python 3 to serve the page, and Node 22 or newer for the tests.

```
npm start        # open http://localhost:8000
npm test
npm run train    # rebuild the model from the data and measure it
```

| Path | What's there |
|---|---|
| `public/engine.js` | The safety rules and the matching |
| `public/symptoms.js`, `public/conditions.js` | The wording for every symptom and condition |
| `public/model.js` | What was learned from the data |
| `tools/train.mjs` | Learns the model and tests it |
| `tests/` | Checks that emergencies always get "help now" |

If you change a rule, add a test for it, and link the source.

If you reuse this code, keep the warnings, and have a medical professional review it before anyone relies on it.

## Who made it

Triage Tag was made by team Clan of Code.

## Licence

The code is under the [MIT licence](LICENSE). The typeface is Mukta by Ek Type, under the SIL Open Font License. The icons are from [Tabler](https://tabler.io/icons), under the MIT licence.
