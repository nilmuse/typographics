# typographics

CSS styles for headings, body text, lists, and code, with font sizes that scale with the viewport. Customize sizes and spacing with CSS variables.

[![npm](https://img.shields.io/npm/v/typographics.svg?colorB=brightgreen)](https://www.npmjs.com/package/typographics)
[![NPM Downloads](https://img.shields.io/npm/dm/typographics.svg?style=flat)](https://www.npmjs.com/package/typographics)

[Demo](https://codepen.io/ux-ui/pen/BavYXRz)

## Installation

```bash
npm install typographics
```

## Quick start

If your bundler supports CSS imports, import the stylesheet in your app's entry file:

```js
import 'typographics';
```

Use native headings and paragraphs, or add a utility class to change the element's default text style:

```html
<article class="article">
  <h1 class="headline-medium">A heading that scales with the viewport</h1>
  <p>Body text uses the fluid body scale.</p>
  <ul class="list-medium">
    <li>List spacing follows the text's line-height.</li>
    <li>Inline <code>code</code> has its own text and background styles.</li>
  </ul>
</article>
```

For custom sizes and breakpoints, see [Styling](#styling).

To load the stylesheet through Sass instead of a JavaScript import:

```scss
@use "typographics/dist/index.css" as *;
```

## Classes

The stylesheet includes styles for native headings, paragraphs, block quotes, inline code, and code blocks, along with these utility classes:

| Classes | Use |
| --- | --- |
| `.display-*`, `.headline-*`, `.title-*` | Heading styles in `large`, `medium`, and `small` sizes. |
| `.body-*` | Body text in `large`, `medium`, and `small` sizes. |
| `.label-*` | Semibold label text in `large`, `medium`, and `small` sizes. |
| `ul.list-*`, `ol.list-*` | Lists in `large`, `medium`, and `small` sizes. |
| `.table-text`, `.table-text-*` | Opt-in table text; see [Table text](#table-text). |

## Styling

Set the fluid-range breakpoints and base font-size endpoints on `:root`. The fluid sizes are calculated there and inherited by descendants, so changing the inputs on a child container alone has no effect on those sizes.

For global or local size adjustments, use the [scale multipliers](#global-and-local-scaling): `--t-body-scale` affects body text and code blocks; `--t-heading-scale` affects headings. You can also set [individual heading endpoints](#heading-endpoints).

### Fluid range (breakpoints)

| Variable                   | Default | Description                               |
| :------------------------- | :-----: | :---------------------------------------- |
| `--t-font-scale-min-width` |  `600`  | Viewport width (px) where scaling starts. |
| `--t-font-scale-max-width` | `1440`  | Viewport width (px) where scaling stops.  |

Body and heading sizes interpolate between these widths and stay at their minimum or maximum outside that range. Viewport calculations use `100vw`, switching to `100lvw` in browsers that support it.

### Typography defaults

| Variable | Default | Description |
| --- | --- | --- |
| `--t-base-font-family` | System font stack below | Font family for body text. |
| `--t-line-height-body` | `1.5` | Unitless body line-height. |
| `--t-line-height-heading` | `1.3` | Unitless heading line-height. |
| `--t-heading-measure` | `50ch` | Maximum inline size of headings (width in horizontal writing modes). |

Default body font stack:

```css
:root {
  --t-base-font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
```

### Base fluid sizes (body/headings)

These variables set the minimum and maximum base font sizes for body text and headings, as multiples of `1rem`.

| Variable                          | Default | Description                                     |
| :-------------------------------- | :-----: | :---------------------------------------------- |
| `--t-body-font-size-min-scale`    | `0.875` | Minimum body font-size scale (at min width).    |
| `--t-body-font-size-max-scale`    | `1.125` | Maximum body font-size scale (at max width).    |
| `--t-heading-font-size-min-scale` |   `1`   | Minimum heading font-size scale (at min width). |
| `--t-heading-font-size-max-scale` | `1.25`  | Maximum heading font-size scale (at max width). |

### Global and local scaling

Use these multipliers to change text size without changing the fluid endpoints or copying internal `calc()` formulas.

| Variable               | Default | Description                                               |
| :--------------------- | :-----: | :-------------------------------------------------------- |
| `--t-body-scale`       |   `1`   | Multiplier for body text, paragraphs, lists, code blocks, and opted-in table text. |
| `--t-heading-scale`    |   `1`   | Multiplier for heading font sizes.                    |

For code block sizing, see [Code blocks](#code-blocks).

Global scale:

```css
:root {
  --t-body-scale: 0.9;
  --t-heading-scale: 0.9;
}
```

Local scale:

```css
.article {
  --t-body-scale: 0.95;
}

.hero {
  --t-heading-scale: 0.9;
}
```

### Heading endpoints

By default, heading styles (`.display-*`, `.headline-*`, `.title-*`) multiply the fluid heading size by a per-style factor, such as `--t-headline-medium`.

To set font sizes for a heading style at the minimum and maximum viewport widths, specify its endpoints:

- `--t-<key>-min`: font-size at `--t-font-scale-min-width`
- `--t-<key>-max`: font-size at `--t-font-scale-max-width`

Example for `.headline-medium`:

```css
.headline-medium {
  --t-headline-medium-min: 28px;
  --t-headline-medium-max: 34px;
}
```

An explicit endpoint replaces its calculated value and bypasses `--t-heading-scale`. To include the multiplier, apply it in the endpoint value:

```css
.headline-medium {
  --t-headline-medium-min: calc(28px * var(--t-heading-scale, 1));
  --t-headline-medium-max: calc(34px * var(--t-heading-scale, 1));
}
```

Available keys:

- `display-large`, `display-medium`, `display-small`
- `headline-large`, `headline-medium`, `headline-small`
- `title-large`, `title-medium`, `title-small`

### Heading wrapping

These variables apply to `h1`–`h6` and every `.display-*`, `.headline-*`, and `.title-*` size.
Set them on `:root`, a container, or an individual heading; nested containers and headings inherit them.

| Variable | Default | Description |
| --- | --- | --- |
| `--t-heading-text-wrap` | `balance` | Line wrapping and balancing, such as `wrap`, `balance`, or `nowrap`. |
| `--t-heading-hyphens` | `inherit` | Hyphenation: `none`, `manual` (use `&shy;` in HTML), or `auto`. |
| `--t-heading-overflow-wrap` | `inherit` | Emergency word breaking: `normal`, `anywhere`, or `break-word`. |
| `--t-heading-word-break` | `inherit` | Word breaking rules, such as `normal`, `keep-all`, or `break-all`. |
| `--t-heading-hyphenate-limit-chars` | `inherit` | Minimum character counts for automatic hyphenation: word length, before the hyphen, and after it, for example `8 3 3`. |

The `inherit` defaults use the parent's settings for the corresponding CSS properties.

For example, allow emergency breaks and automatic hyphenation inside `.article`:

```css
.article {
  --t-heading-overflow-wrap: anywhere;
  --t-heading-hyphens: auto;
  --t-heading-hyphenate-limit-chars: 8 3 3;
}
```

Use ordinary CSS outside layers, or the later `components` / `utilities` layers, for direct overrides.
The heading declarations can override native property rules in earlier layers.

Automatic hyphenation requires the correct `lang` attribute and an available language dictionary.
Results vary by browser and language. Browsers without
[`hyphenate-limit-chars`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/hyphenate-limit-chars)
support ignore the limit.

### Spacing

The `lh` unit is relative to the element's computed line-height. Heading spacing has two optional custom properties:

| Variable                   | Default  | Description                                                     |
| :------------------------- | :------: | :-------------------------------------------------------------- |
| `--t-heading-space-before` | `1.25lh` | Start margin when a heading does not immediately follow another heading. |
| `--t-heading-space-after`  | `0.5lh`  | End margin, set to zero when the heading is its parent's last child. |

Set either property on `:root`, a container, or an individual heading. Container values are inherited:

```css
.article {
  --t-heading-space-before: 1lh;
  --t-heading-space-after: 0.35lh;
}
```

When two headings are adjacent, or a paragraph immediately follows a heading, the second element has no start margin. The first heading's end margin controls the space between them:

```html
<article class="article">
  <h2>Section</h2>
  <h3>Subsection</h3>
  <p>Article text.</p>
</article>
```

These rules apply to `h1`–`h6`, the `large`, `medium`, and `small` variants of `.display-*`, `.headline-*`, and `.title-*`, and paragraphs styled with `p`, `.body-large`, `.body-medium`, or `.body-small`. They apply only to adjacent siblings with the same parent, not across wrappers. Other paragraph margins are unchanged.

Headings, paragraphs, and `.label-*` / `.body-*` utilities have no end margin when they are the last (or only) child of their parent. They keep that margin when another element follows.

Use ordinary CSS outside layers, or in the later `components` / `utilities` layers, to override margins or last-child trimming. To adjust the space between adjacent elements using a single margin, change the first heading's end margin and leave the next element's start margin at zero. In column flex or single-column grid layouts, the container's `gap` adds to that margin.

### Lists

The `ul.list-*` and `ol.list-*` utilities set list padding and item spacing:

- `padding-inline-start: 2.5rem` by default
- `li { margin-block: 0.25lh; }`

To adjust the list container's padding, use this custom property:

| Variable                | Default  | Description                                       |
| :---------------------- | :------: | :------------------------------------------------ |
| `--t-list-padding-left` | `2.5rem` | Base padding if you build your own list wrappers. |

### Quotes

Native `blockquote` elements use the fluid body size and quote spacing. Wrap
an attributed quote in a `figure` with a `figcaption`:

```html
<figure>
  <blockquote>
    <p>The quoted text.</p>
  </blockquote>
  <figcaption>— The author</figcaption>
</figure>
```

The same spacing works for a figure without a caption and for a standalone
`blockquote`. A figure with a direct child `blockquote` provides the outer spacing;
the quote itself has no margins. Other figures and their captions keep their
existing styles. A caption can appear before or after the quote.

Quote containers use the fluid body size with the local `--t-body-scale`. Text utilities
inside the quote keep their own sizes. The caption inherits its font size and
line-height from the figure, along with font family, weight, and color.
Paragraphs directly inside the caption inherit its size and line-height unless
they use `.body-*` or `.label-*` utilities.

| Variable | Default | Description |
| --- | --- | --- |
| `--t-quote-space-before` | `0.75lh` | Outer start margin. |
| `--t-quote-space-after` | `0.75lh` | Outer end margin, set to zero when the element is its parent's last child. |
| `--t-quote-indent` | `1lh` | Outer margin on both inline sides, following the writing direction. |
| `--t-quote-caption-space` | `0.5lh` | Gap between the quote and its adjacent caption, in caption line-height units. |
| `--t-quote-caption-font-size` | `inherit` | Inherits the figure's font size; an explicit size bypasses body scaling. |
| `--t-quote-caption-line-height` | `inherit` | Inherits the figure's line-height. |

Set these properties on `:root`, a container, the quote figure, or a standalone
blockquote. For example:

```css
.article {
  --t-quote-indent: 0;
  --t-quote-caption-space: 0.75lh;
}
```

The first direct child of a quote or its caption has no start margin; the last
has no end margin. Spacing between the other children is unchanged. In
flex and grid layouts, a container's `gap` adds to the margins. Use unlayered CSS
or the later `components` / `utilities` layers for direct overrides.

### Table text

Add `table-text` to a native table to enable fluid text sizing. The font size uses the body size formula and the table's `--t-body-scale`, including values inherited from a container.

```html
<table class="table-text">
  <caption>Package formats</caption>
  <thead>
    <tr><th scope="col">Package</th><th scope="col">Format</th></tr>
  </thead>
  <tbody>
    <tr><td>typographics</td><td>CSS only</td></tr>
  </tbody>
</table>
```

Use one of these standalone classes for a preset size. Each uses the same font size and line-height as its corresponding `.body-*` style, including fluid sizing and local body scaling:

| Class                 | Text metrics match | Line-height |
| :-------------------- | :----------------- | :---------: |
| `table-text-large`    | `.body-large`      | `1.5`       |
| `table-text-medium`   | `.body-medium`     | `1.45`      |
| `table-text-small`    | `.body-small`      | `1.35`      |

```html
<table class="table-text-large">
  <tr><td>Text matching body-large.</td></tr>
</table>

<table class="table-text-small">
  <tr><td>Text matching body-small.</td></tr>
</table>
```

Each preset works on its own; adding `table-text` is optional. The base `table-text` class uses the fluid body size and reads its line-height from `--t-line-height-body`, falling back to `1.5`. Presets use the line-heights listed above.

| Variable                | Default                                 | Description                                      |
| :---------------------- | :-------------------------------------- | :----------------------------------------------- |
| `--t-table-font-size`    | Fluid body size or selected preset size | Explicit font-size override; bypasses body scaling. |
| `--t-table-line-height`  | Base or selected preset line-height     | Line-height for table text.                       |

These properties take precedence over the base and preset defaults. Set them on `:root`, a container, or the table itself. For example, use a table inside `.article` for local scaling, or add `compact-report` to the table's classes for an explicit size:

```css
.article {
  --t-body-scale: 0.95;
}

.compact-report {
  --t-table-font-size: 0.875rem;
  --t-table-line-height: 1.4;
}
```

Font family and color follow normal inheritance. Native `th` emphasis and alignment stay unchanged. Paragraphs that are direct children of the table's caption or cells inherit their parent's font size, line-height, and weight. Explicit `.body-*` and `.label-*` styles keep their own text settings. Paragraphs inside other wrappers or nested tables without a table text class keep their existing paragraph styles.

The table text classes set only text properties. The application controls margins, cell padding, borders, backgrounds, widths, column layout, alignment, wrapping, and scrolling. Existing global typography rules still apply, including paragraph margins. Changing text metrics can change wrapping and row heights. Use ordinary CSS outside layers, or the later `components` / `utilities` layers, for direct overrides.

### Inline code

These properties customize inline code fragments (`code:not(pre code)`):

| Variable                        | Default | Description                                |
| :------------------------------ | :------ | :----------------------------------------- |
| `--t-monospace-font-family`     | Monospace stack below | Font family for inline code and code blocks. |
| `--t-code-inline-font-size`     |                                     `1em`                                     | Font-size relative to surrounding text.    |
| `--t-code-inline-line-height`   |                                      `1`                                      | Line-height for inline code.               |
| `--t-code-inline-bg`            |                               `rgb(0 0 0 / 5%)`                               | Background color.                          |
| `--t-code-inline-color`         |                                   `#24292f`                                   | Text color.                                |
| `--t-code-inline-border-radius` |                                    `0.3em`                                    | Corner radius.                             |
| `--t-code-inline-padding`       |                                `0.25em 0.4em`                                 | Padding.                          |
| `--t-code-inline-margin`        |                                  `0 0.25em`                                   | Margin.                           |
| `--t-code-inline-border-color`  |                              `rgb(0 0 0 / 10%)`                               | Color of the 1px ring around inline code. |

Default monospace stack:

```css
:root {
  --t-monospace-font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}
```

### Code blocks

Code blocks follow the fluid body size by default. Set `--t-code-block-font-size` to use an explicit size instead of the fluid calculation, bypassing `--t-body-scale` and `--t-code-block-scale`.

These properties customize `pre` elements and their nested `code`:

| Variable                       |       Default       | Description                               |
| :----------------------------- | :-----------------: | :---------------------------------------- |
| `--t-code-block-scale`         |         `1`         | Additional multiplier for the fluid body size, applied on top of `--t-body-scale`. |
| `--t-code-block-font-size`     | Fluid body font-size | Explicit font-size override.              |
| `--t-code-block-line-height`   |        `1.6`        | Line-height for code blocks.              |
| `--t-code-block-bg`            |      `#F5F5F5`      | Background color.                         |
| `--t-code-block-color`         |      `#24292f`      | Text color.                               |
| `--t-code-block-padding`       |    `1.2rem 2rem`    | Padding.                         |
| `--t-code-block-margin`        |      `1.3em 0`      | Vertical margin.        |
| `--t-code-block-border-radius` |      `0.6rem`       | Corner radius.                            |

## License

[MIT](./LICENSE)
