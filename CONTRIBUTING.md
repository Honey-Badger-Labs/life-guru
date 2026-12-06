# Contributing to Life Guru

Thank you. Life Guru is in its founding phase, so the most useful contributions now are **feedback, knowledge proposals and reviews of the founding decisions**.

## Knowledge

1. Open a [Knowledge contribution](https://github.com/Honey-Badger-Labs/life-guru/issues/new?template=knowledge-contribution.yml) issue.
2. Say what kind of knowledge it is: research, professional perspective, philosophical interpretation, emerging hypothesis, lived experience, experts disagree, or general reasoning.
3. Give your sources. A research or professional claim must cite a source the reviewer can read; a source enters `data/sources.json` with `read: true` only after someone has read it and noted the date.
4. Say what it cannot tell people, and any other perspectives.

Reviewers check sources, licence, safety and wording in public before an entry is published. Entries are reviewed again on their review date and can be corrected or withdrawn.

**Never paste anyone’s private reflections.** Nothing moves from a person’s journal into the Commons except on purpose, by them.

## Code

- No build step, no dependencies. Keep `index.html` working from any static host.
- Facts live in `data/`, never in the page. Run `npm test` before every commit.
- One change per pull request. Changes touching safety, personal data or governance need a human maintainer’s approval; no AI agent merges them.

## Sign-off

Licences are not chosen yet. When they are, contributions will use a Developer Certificate of Origin sign-off (`git commit -s`) so nobody gives away rights they did not mean to.
