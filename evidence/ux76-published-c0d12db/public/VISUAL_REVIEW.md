# Published visual composition review

30 November 2026; exact published product main `c0d12db6cd4d50792afec82a07ee68488d0087e6`. The owner shared a tablet screenshot of Read bits in binary and hexadecimal and asked whether the new style had been checked for beauty. The visual question is distinct from the passing action/editor/result checks.

## Observations

The muted palette, readable typography, legible controls and compact nibble grouping are strengths. The action and observed result workbench is coherent once reached. However, the initial page feels disproportionately top-heavy: long introductory text, a narrow left-aligned scratch activity surrounded by unused horizontal space, followed by more instructional text before the editable workbench. This is especially conspicuous on tablet and desktop. The small scratch controls should not simply be enlarged to fill the gap.

The following measurements are in CSS pixels, with initial scroll position at zero, in both themes. The captures do not scroll to make the editor appear.

| Viewport | Scratch / available width | App header height | Editor top | Visible editor initially |
| --- | ---: | ---: | ---: | ---: |
| 360 × 800 | 333 / 333 | 202 | 1448 | 0 |
| 768 × 1024 | 360 / 734 | 157 | 1101 | 0 |
| 1024 × 900 | 360 / 983 | 97 | 1012 | 0 |
| 1440 × 1000 | 360 / 1232 | 97 | 1025 | 0 |

At 768 px the model occupies roughly 49% of workspace width, leaving 374 px unused beside it. At 1440 px it occupies 29%, leaving 872 px. The actual editor is below the initial viewport in all eight width/theme combinations.

## Raw captures

- [Tablet, light](visual-review/read-bits-768-light-top.png) · [Tablet, dark](visual-review/read-bits-768-dark-top.png)
- [Desktop, light](visual-review/read-bits-1440-light-top.png) · [Desktop, dark](visual-review/read-bits-1440-dark-top.png)
- [1024 px, light](visual-review/read-bits-1024-light-top.png) · [1024 px, dark](visual-review/read-bits-1024-dark-top.png)
- [Phone, light](visual-review/read-bits-360-light-top.png) · [Phone, dark](visual-review/read-bits-360-dark-top.png)
- [Raw measurements](visual-review/composition.json)

## Independent design disposition requested

Please review responsive composition, hierarchy, spacing and the path to the workbench as a whole, especially on tablet. Consider how to make purposeful use of the available horizontal space without reintroducing oversized bit controls, and how to reduce vertical displacement without hiding source or changing semantics. These are findings and review topics, not an independently invented replacement layout or new acceptance rule. Preserve the working adjacent action, real-result visibility and complete editable source. No product changes were made for this review.
