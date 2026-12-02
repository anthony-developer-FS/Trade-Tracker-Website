# Feature checklists

A report-style checklist for every user-facing page: each feature, a short description and its status.
Open [`feature-checklists.html`](feature-checklists.html) in a browser to read it (it loads fonts from Google Fonts).

| File | What it is |
| --- | --- |
| `features.json` | The single source of truth. Every page, feature, description and status. |
| `template.html` | The report's design. Rarely needs editing. |
| `build.py` | Combines the two into `feature-checklists.html`. |
| `feature-checklists.html` | The generated report. Do not edit by hand. |

## Statuses

`built` works today · `ui` screen built but on sample data or not connected · `progress` being built ·
`planned` not started · `later` after launch · `removed` dropped (keep the entry as a record).

A feature is `built` only if it can be used in the app today.

## Updating

1. Edit `features.json`: change a feature's `status`, or add `{ "name": ..., "desc": ..., "status": ... }` (optional `"note"`) to a page's section. Add a whole page under `pages`.
2. Run `python3 docs/feature-checklists/build.py` (Python 3, no packages).
3. Commit `features.json` and `feature-checklists.html` together.

Pages with `"proposed": true` do not exist yet; their features are suggestions to confirm.
Each page's `source` lists the files its features were checked against.

Workflow rules: every new feature starts with a grill-me conversation, and these checklists are updated
whenever a feature is added, changed or removed.
