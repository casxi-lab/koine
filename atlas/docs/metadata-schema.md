# casxi-build document metadata, version 1 (draft for ADR-0041)

This is the working specification that the casxi-build ADR, governance page, templates and
`scripts/check_metadata.py` implement, and that the casxi-atlas extractor reads. The Chinese
governance text in casxi-build is authoritative once merged; this file is the design input.

Owner decisions (2026-11-11): YAML front matter parsed with a hash-pinned PyYAML; the TS-09
criteria line moves to the first body line after the front matter and is mirrored in a field;
backfill ADRs (40), active-project history records and proposals, add a cross-project column to
the krepi/kalyx/kyto version tables, and restructure the status-page registers; the site is
published later as a dedicated homelab service behind authentik.

## 1. Block rules

- The block starts at line 1 with `---` and ends at the next line that is exactly `---`. Nothing
  precedes it (no BOM, no blank line). One blank line follows it, then the H1 (or, for batch and
  close records, the criteria line, then the H1 — see §4).
- Content is YAML parsed with `yaml.safe_load` (PyYAML pinned in `requirements.txt` with
  `--require-hashes`). The result must be a mapping. No anchors, aliases, tags, multi-documents or
  comments. Keys are ASCII `snake_case`. Unknown keys are errors.
- Values are scalars, flow or block lists, and (only where stated) flow mappings. Strings that
  contain `：`, `#`, `[`, `]`, `{`, `}`, `,` or leading `@`/`*`/`&` are quoted with double quotes.
- No `$`, no Markdown links and no backticks inside the block (the body carries the prose).
- `check-docs.py` strips the block before its body checks (title count, math, links, tables), so
  line numbers in body diagnostics stay correct (it replaces the block by blank lines).
- `kind` is required and selects the schema. A file without front matter is still valid for the
  directories where metadata is optional (see §7).

## 2. Reference grammar (validated)

| Type | Grammar | Example |
| --- | --- | --- |
| task / milestone | the full ID, as the plans define it | `krepi/0.1/F03/T09`, `kyto/0.1/H00` |
| criterion | task ID + `#` + `D\d+` | `krepi/0.1/F01/T00#D3` |
| ADR | `ADR-\d{4}` (must exist) | `ADR-0036` |
| finding | `(KD|CD|UD|MD)-\d{2,3}` | `KD-65` |
| owner decision | `OD-[KCUM]?\d{2}` | `OD-K09` |
| PR | `<repo>#<n>` | `krepi#34`, `casxi-build#319` |
| commit | `<repo>@<sha7..40>` | `krepi@dc973a0` |
| artifact | `<repo>@<sha>:<path>` or `<repo>:<path>`; casxi-build files as repository paths | `krepi@dc973a0:docs/domains/boot-platform/context/contract.md` |
| document | casxi-build repository path (must exist) | `progress/history/krepi/2026-11-10-f03-t09-start.md` |
| date | `YYYY-MM-DD` (America/Los_Angeles) | `2026-11-10` |

Repository keys: `casxi-build`, `krepi`, `kalyx`, `kosmo`, `kyto`, `kamp`, `krino`, `kyklo`,
`kyma`, `ktema`, `casxi-cas`, `casxi-system`. Archived namespaces (`system/…`, `cas/…`) and retired
IDs (`kyma/…`) are accepted only where `check_krepi_stages.py` already accepts them.

## 3. ADRs (`docs/decisions/NNNN-*.md`, except the 0008 alias stub)

```yaml
---
kind: adr
date: 2026-11-11
status: accepted
projects: [krepi]
relations:
  - {type: revises, adr: ADR-0020, part: "决策 3 的 P2"}
  - {type: within, adr: ADR-0021, part: "OM-2、OM-3、OM-7"}
delivers: [krepi/0.1/F01/T00#D3]
concludes: [OD-K14]
basis: [progress/history/krepi/2026-11-11-f04-t08-start.md]
---
```

| Key | Required | Meaning |
| --- | --- | --- |
| `date` | yes | adoption date; equals the first date of the `日期` bullet |
| `status` | yes | `proposed`, `accepted`, `superseded`, `partially-superseded` |
| `projects` | yes | project keys the decisions bind (`build` for governance-only) |
| `relations` | no | outgoing relations: `type` (below), `adr`, optional `part` (quoted text as written) |
| `delivers` | no | task criteria this ADR delivers (`交付 … D3–D5`) |
| `concludes` | no | owner decisions concluded (`结案 OD-K03`, `对 OD-K14 作出结论`) |
| `basis` | no | records and proposals in `依据` |

Relation types and the verbs they stand for: `revises` 修订; `reinterprets` …的读法; `supersedes`
取代; `partially-supersedes` 替代范围/部分取代; `supplements` 补充; `refines` 细化/后续细化;
`extends` 扩展; `generalizes` 推广; `implements` 落实/执行/写定; `within` 在…之内选择;
`applies` 记录/重新确定…的适用; `consistent-with` 一致/同向/遵循/延续/继/并行/共同实施;
`overlaps` 交叠; `related` 关联. Negated mentions ("不修订", "不变", "正文不改") are not relations.

The number and title are not repeated: the filename and the H1 are authoritative. The checker
also verifies that every ADR named in a `revises`/`supersedes`/`partially-supersedes`/`reinterprets`
relation has a `后续变更` bullet that names the revising ADR (warning in v1, error after the
backfill PR).

## 4. History records (`progress/history/<dir>/YYYY-MM-DD-*.md`)

`kind` is the record kind:

| kind | Use | Kind-specific keys |
| --- | --- | --- |
| `start` | 开工记录 | `task`, `baseline`, `denominators` |
| `batch` | 批次记录 | `task`, `batch`, `criteria_checked` or `criteria_unchecked` |
| `close` | 关闭记录, or the last batch that closes the task | as `batch`, plus `closes: true` |
| `stop` | 停止记录 | `task`, `batch` |
| `decision` | 决策记录 (owner decisions inside a task) | `task`, `batch`, `adrs` |
| `plan-change` | 计划变更、拆分 | `tasks` (affected), `adrs` |
| `owner-pause` | 负责人暂停 | `tasks` |
| `founding`, `instantiation` | 立项、实例化 | `projects`, `adrs` |
| `checkpoint` | 检查点（标签） | `tag` (`<repo>@<tag>`), `commit` |
| `sample` | 样件下单、到货、开箱 | `sample` (quoted model), `event` (`ordered`, `arrived`, `unboxed`) |
| `maintenance` | 维护记录 | `adrs` |
| `review`, `reply`, `directive` | 审查、答复、负责人临时指令 | `task` optional |

Common keys (all optional unless stated):

| Key | Meaning |
| --- | --- |
| `kind` | required |
| `date` | required; record date. `date_end` for ranges |
| `task` | primary task or milestone |
| `tasks` | other tasks or milestones the record changes |
| `batch` | batch number (integer) |
| `criteria_checked` | criteria keys ticked in this batch, e.g. `[D2]`; must match the criteria line |
| `criteria_unchecked` | the n of "本批未勾选（第 n 次）" |
| `criteria_progress` | flow mapping of counted criteria, e.g. `{D3: "8/16", D4: "1/2"}` |
| `closes` | `true` on the record that closes the task |
| `prs` | implementation PRs, and casxi-build PRs other than the one that adds the record |
| `merges` | merge commits in implementation repositories |
| `artifacts` | files the batch produced or froze (component files, proposals, data files) |
| `adrs` | ADRs introduced or adopted by this record's work (not mere citations) |
| `findings` | findings registered by this record |
| `resolves` | findings and owner decisions resolved by this record |
| `baseline` | commits the start record pins (`casxi-build@…`, `krepi@…`) |
| `denominators` | flow mapping criterion → total (integer) for counted criteria |

Not stored (derived from git by readers): the casxi-build PR and merge commit that add the file,
its merge time, later amendments.

**Criteria line (TS-09 as amended).** Batch, close, stop and decision records put
"本批勾选：Dk…" or "本批未勾选（第 n 次）" on the first line after the front matter (line after the
blank line that follows `---`), then a blank line, then the H1. The checker verifies the line
exists and matches `criteria_checked` / `criteria_unchecked`.

## 5. Proposals (`docs/proposals/*.md`, except frozen `cas-*.md`)

```yaml
---
kind: proposal
id: SYS-WAIT-001
task: krepi/0.1/F01/T00
batch: 1
criteria: [D1, D2]
status: decided
decided_by: [ADR-0020]
---
```

`status`: `open`, `decided`, `superseded`, `withdrawn`. `id` only where a stable ID exists.

## 6. Plans and status pages (tables, not front matter)

- **Version tables.** `plans/krepi.md` (阶段), `plans/kalyx.md` and `plans/kyto.md` (版本) gain a
  column `配对与外部前提` like `plans/kosmo.md`. Grammar: clauses separated by `；`; each clause names
  exactly one other-project version (`kosmo 0.4`), tag (`` kalyx `v0.3.0` ``) or target-scope item
  (`kyto「HIL 的 CM5 板型」`), introduced by one of `与 … 配对`, `锁定 …`, `前提：…`, `门在 … 之后`,
  `… 期间`; `—` when none.
- **Findings (发现登记).** Columns become `| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |`.
  `状态` ∈ `OPEN`, `ABSORBED` (纳入某任务的开工记录), `RESOLVED`, `TRANSFERRED` (改归另一项目),
  `DEFERRED`. `来源` is the task (and `批 n`) or PR that registered it. `建议归属` keeps its prose and
  names owner tasks by full ID. Resolved rows stay in the table (moved to a `### 已处置` sub-table
  with the same columns); rows deleted before adoption are not restored — readers recover them
  from git.
- **Owner decisions (待负责人决定).** A `### 已决定` sub-table `| 编号 | 决定日期 | 结论 | 记入 |`
  receives a row when an item is decided (instead of a prose sentence in the intro); the open
  table keeps `| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |` in every project.

## 7. Where metadata is required

- From adoption: every new ADR, history record (in `krepi`, `kalyx`, `kosmo`, `kyto`,
  `maintenance`) and proposal carries front matter; templates show it.
- Backfilled (owner-approved list): ADR-0001–0040 (not the 0008 alias stub); all records in
  `progress/history/{krepi,kalyx,kosmo,kyto,kyma,maintenance}/`; `docs/proposals/` except `cas-*`.
- Never: `plans/archive/**`, `progress/archive/**`, `progress/history/{system,cas,roadmap}/**`,
  `progress/history/linear.md`, `docs/proposals/cas-*.md`.
