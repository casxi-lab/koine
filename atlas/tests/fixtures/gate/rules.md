---
kind: batch
note: PR #1 and main@1234567 in the front matter
---

# Bare references

Reported:

- A bare number #12 and PR #13.
- With a repository name: kalyx PR #59, kalyx #60 and kalyx PR#61.
- Not repository keys: build#12, system#7 and homelab-build#145.
- Link text: [PR #14](https://github.com/casxi-lab/koine/pull/14) and [see kalyx PR#62][ref].
- Commits: main@c7bdb98, main@`c7bdb98`, koine main@c7bdb98, kyto origin/main@abcdef0 and `main@1234abc`.
- Quoted: 「PR #15」.
- In inline code but read by the site: `kalyx PR#63` and `build#16`.
- Outside the code span: `PR` #32.

| 任务 | PR |
| --- | --- |
| x | #17 |

Not reported:

- Written right: krepi#34, casxi-build#319, koine#879, krepi@dc973a0, `kalyx#59`.
- Words before the number: PR#12, homelab#10, a/#1, &#8212;, C#2, x-#3.
- Not a number or not a commit: #12a, #abc, main@c7bdb98x, domain@c7bdb98, x-main@c7bdb98, main@C7BDB98, main@123456.
- In inline code: `#12`, `PR #12`, `mov r0, #4`.
- A code span over two lines: `x #30
  y #31` z.
- In link destinations and URLs: [x](https://github.com/casxi-lab/koine/pull/1#issuecomment-12), [y](a.md#3), https://example.org/#12, <https://example.org/main@c7bdb98>.

[ref]: https://github.com/casxi-lab/kalyx/pull/62#12

> A quote with PR #20 and main@c7bdb98.
>
> - nested #21

- A list item

  > quoted in the item #22

      indented code #23 main@c7bdb98

```text
fenced #24 main@c7bdb98
```

- item

  ```
  fenced in an item #25
  ```
