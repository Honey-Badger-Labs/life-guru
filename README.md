# Life Guru

**Life is a journey. Let’s navigate it together.**

A community-governed initiative, built in the open, to help people navigate life through open knowledge, collective intelligence and responsible technology. Part of the [Honey Badger Labs](https://honey-badger-labs.github.io/) shelf (sustainability; it will link to SustainNet later).

Live: **https://honey-badger-labs.github.io/life-guru/**

> Early prototype, founding phase. Not medical, psychological, legal or financial advice.

## What it does now

| Tab | |
|---|---|
| **Compass** | Rate six areas of life (Health, Relationships, Purpose, Security, Freedom, Joy) for how they are *now* and how much they *matter*. A radar shows both, and the biggest gap that matters is suggested as a place to start. Readings are kept over time. |
| **Navigate** | The LIFE loop (draft): **Look** at where you are, **Imagine** what better looks like, **Focus** on one small step, **Evaluate** what happened, then go round again. Each journey keeps its earlier rounds. |
| **Commons** | The first shape of the Knowledge Commons. Every entry carries its kind of evidence, sources, limits, other perspectives, licence and review date. The seed entries are Life Guru’s own reflection practices, labelled *general reasoning*. Evidence-based entries arrive through reviewed contributions. |
| **Your data** | No accounts, no tracking, no network calls. Everything stays in your browser; download it, load it back, or delete it all. |
| **About** | Mission, the seven principles, and where the initiative stands. |

There is no AI in this version. When it comes it will be replaceable, cite its sources and say when it does not know ([blueprint](docs/blueprint.md), section 6).

## Run it

No build step and no dependencies.

```bash
npm run serve     # http://localhost:8000
npm test          # data checks and core logic (Node 20+)
```

It has to be served (it loads `data/*.json`); opening `index.html` from disk will not work.

| Path | |
|---|---|
| `index.html`, `styles.css`, `app.js` | The page |
| `core.js` | Pure logic (compass, loop, knowledge checks, export), tested in `test/` |
| `data/compass.json` | The six dimensions and the draft LIFE loop prompts |
| `data/knowledge.json` | Knowledge Commons entries |
| `data/sources.json` | Sources; `read: false` means a candidate nobody has checked yet |
| `docs/blueprint.md` | The approved product direction (strategic baseline v0.2) |
| `docs/decisions.md` | Founding decisions, open and made |

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). Knowledge is proposed through the **Knowledge contribution** issue form and reviewed in the open.

## Licence

The code is free for noncommercial use under the [PolyForm Noncommercial License 1.0.0](LICENSE): anyone may read, run, change and share it for personal use, study, charities, schools and public bodies. Commercial use needs a licence from the copyright holder (open an issue to ask). The knowledge, prompts, documentation, name and logo are all rights reserved: free to read and link to, not to copy or reuse without permission. [LICENSE-CONTENT.md](LICENSE-CONTENT.md) says which files are which.

The code is public to read, but this is a *source-available* licence, not an OSI open-source one, because commercial use needs permission.

Made with AI tools, openly.
