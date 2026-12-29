import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { chromium, firefox, webkit } from 'playwright';

const css = readFileSync(new URL('../dist/index.css', import.meta.url), 'utf8');
const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const headingClasses = ['display', 'headline', 'title'].flatMap(group =>
  ['large', 'medium', 'small'].map(size => `${group}-${size}`));
const headings = [
  ...headingTags.map(tag => ({ tag, className: '' })),
  ...headingClasses.map(className => ({ tag: 'div', className })),
];
const bodies = [
  { tag: 'p', className: '' },
  ...['large', 'medium', 'small'].map(size => ({ tag: 'div', className: `body-${size}` })),
];
const viewports = [600, 1024, 1440];
const browserName = process.env.PLAYWRIGHT_BROWSER || 'chromium';
const wrappingProperties = ['text-wrap', 'hyphens', 'overflow-wrap', 'word-break', 'hyphenate-limit-chars'];
let browser;
let page;

before(async () => {
  browser = await ({ chromium, firefox, webkit })[browserName].launch({
    executablePath: process.env[`PLAYWRIGHT_${browserName.toUpperCase()}_EXECUTABLE_PATH`] || undefined,
  });
  page = await browser.newPage();
});

after(async () => {
  await browser?.close();
});

function node(tag, className = '', text = 'Sample text', attributes = '') {
  return `<${tag} data-child class="${className}" ${attributes}>${text}</${tag}>`;
}

function heading(descriptor, text = 'Heading', attributes = '') {
  return node(descriptor.tag, descriptor.className, text, attributes);
}

function fixture(id, children, { layout = 'flow', gap = 0, style = '', className = '' } = {}) {
  return `<section data-fixture="${id}" data-gap="${gap}" class="fixture ${layout} ${className}"
    style="gap:${gap}px;${style}">${children.join('')}</section>`;
}

async function render(markup, { width = 1024, extraCss = '' } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.setContent(`<!doctype html><html><head><style>${css}</style><style>
    body { margin: 0; }
    .fixture { border: 1px solid transparent; margin: 0; }
    .flex { display: flex; flex-direction: column; }
    .grid { display: grid; grid-template-columns: minmax(0, 1fr); }
    ${extraCss}
    </style></head><body>${markup}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(wrappingProperties => [...document.querySelectorAll('[data-fixture]')].map(parent => ({
    id: parent.dataset.fixture,
    gap: Number(parent.dataset.gap),
    children: [...parent.querySelectorAll(':scope > [data-child]')].map(element => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        height: rect.height,
        fontSize: parseFloat(style.fontSize),
        lineHeight: parseFloat(style.lineHeight),
        start: parseFloat(style.marginBlockStart),
        end: parseFloat(style.marginBlockEnd),
        wrapping: Object.fromEntries(wrappingProperties.map(property => [property, style.getPropertyValue(property)])),
      };
    }),
  })), wrappingProperties);
}

// Browsers round used lengths to subpixels; compare layout, not CSS serialization.
function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) <= 0.08,
    `${message}: expected ${expected}px, received ${actual}px`);
}

function assertHeadingChain(row) {
  const [first] = row.children;
  near(first.start, 1.25 * first.lineHeight, `${row.id}: ordinary leading heading space`);
  for (let index = 0; index < row.children.length - 1; index++) {
    const current = row.children[index];
    const next = row.children[index + 1];
    near(current.end, 0.5 * current.lineHeight, `${row.id}: heading ${index} outgoing space`);
    near(next.start, 0, `${row.id}: following element ${index + 1} leading space`);
    near(next.top - current.bottom, current.end + row.gap,
      `${row.id}: actual gap after heading ${index}`);
  }
}

function wrapTokens(values) {
  return wrappingProperties.map((property, index) => `--t-heading-${property}:${values[index]}`).join(';');
}

async function assertWrapping(actual, values, message) {
  const expected = await page.evaluate(({ properties, values }) => {
    const probe = document.createElement('div');
    document.body.append(probe);
    properties.forEach((property, index) => probe.style.setProperty(property, values[index]));
    const style = getComputedStyle(probe);
    const result = Object.fromEntries(properties.map(property => [property, style.getPropertyValue(property)]));
    probe.remove();
    return result;
  }, { properties: wrappingProperties, values });
  assert.deepEqual(actual, expected, message);
}

test('default wrapping preserves inherited native settings and the fluid heading scale', async () => {
  const factors = [5.7, 3.2, 2.8, 2.4, 2, 1.8, 5.7, 4.5, 3.6, 3.2, 2.8, 2.4, 2.2, 2, 1.8];
  for (const width of [320, ...viewports, 1920]) {
    const rows = await render(headings.map((descriptor, index) =>
      fixture(`${index}`, [heading(descriptor), node('p')])).join(''), { width });
    for (const [index, row] of rows.entries()) {
      await assertWrapping(row.children[0].wrapping, ['balance', 'manual', 'normal', 'normal', 'auto'], row.id);
      const base = 16 * (1 + 0.25 * Math.min(1, Math.max(0, (width - 600) / 840)));
      near(row.children[0].fontSize, base * factors[index], `${width}px heading ${index}: fluid size`);
      near(row.children[0].lineHeight, row.children[0].fontSize * 1.3, `${row.id}: heading line height`);
      assertHeadingChain(row);
    }
  }
  const inherited = ['balance', 'none', 'anywhere', 'keep-all', '9 4 4'];
  const rows = await render(headings.map(descriptor => fixture(descriptor.className || descriptor.tag,
    [heading(descriptor, '<em>Inherited settings</em>'), node('p')], {
      style: wrappingProperties.slice(1).map((property, index) => `${property}:${inherited[index + 1]}`).join(';'),
    })).join(''));
  for (const row of rows) await assertWrapping(row.children[0].wrapping, inherited, row.id);
  const inline = await page.locator('em').evaluateAll(elements => elements.map(element => {
    const child = getComputedStyle(element);
    const parent = getComputedStyle(element.parentElement);
    return ['hyphens', 'overflow-wrap', 'word-break', 'hyphenate-limit-chars']
      .every(property => child.getPropertyValue(property) === parent.getPropertyValue(property));
  }));
  assert.ok(inline.every(Boolean), 'inline content inherits native heading settings');
});

test('wrapping tokens inherit through root and nested containers with per-heading overrides', async () => {
  const root = ['wrap', 'auto', 'anywhere', 'keep-all', '8 3 3'];
  const container = ['nowrap', 'none', 'normal', 'break-all', '10 4 4'];
  const element = ['balance', 'manual', 'break-word', 'normal', '12 5 5'];
  const markup = headings.map(descriptor => [
    fixture('root', [heading(descriptor), node('p')]),
    `<div style="${wrapTokens(container)}"><div>${fixture('container', [heading(descriptor), node('p')])}
      ${fixture('element', [heading(descriptor, 'Heading', `style="${wrapTokens(element)}"`), node('p')])}</div></div>`,
  ].join('')).join('');
  const rows = await render(markup, { extraCss: `:root { ${wrapTokens(root)} }` });
  for (const row of rows) {
    await assertWrapping(row.children[0].wrapping, { root, container, element }[row.id], row.id);
    near(row.children[0].lineHeight, row.children[0].fontSize * 1.3, `${row.id}: line height`);
    assertHeadingChain(row);
  }
});

test('native overrides in unlayered CSS and later layers take precedence over wrapping tokens', async () => {
  const values = ['wrap', 'none', 'normal', 'normal', 'auto'];
  const declarations = wrappingProperties.map((property, index) => `${property}:${values[index]}`).join(';');
  for (const layer of [null, 'components', 'utilities']) {
    const rule = `[data-child] { ${declarations} }`;
    const rows = await render(headings.map(descriptor => fixture(descriptor.className || descriptor.tag,
      [heading(descriptor)], { style: wrapTokens(['balance', 'auto', 'anywhere', 'break-all', '8 3 3']) })).join(''),
    { extraCss: layer ? `@layer ${layer} { ${rule} }` : rule });
    for (const row of rows) await assertWrapping(row.children[0].wrapping, values, `${layer}: ${row.id}`);
  }
});

test('heading wrapping tokens leave body text, lists, tables and code unchanged', async () => {
  const markup = '<p>Body</p><p class="body-small">Small body</p><ul class="list-medium"><li>List</li></ul>' +
    '<table class="table-text"><tr><td>Cell</td></tr></table><pre><code>Block</code></pre><code>Inline</code>';
  const snapshot = () => page.evaluate(properties => [...document.querySelectorAll('body *')].map(element => {
    const style = getComputedStyle(element);
    return properties.map(property => style.getPropertyValue(property));
  }), [...wrappingProperties, 'font-size', 'line-height', 'margin-block-start', 'margin-block-end']);
  await render(markup);
  const baseline = await snapshot();
  await render(markup, { extraCss: `:root { ${wrapTokens(['nowrap', 'auto', 'anywhere', 'break-all', '8 3 3'])} }` });
  assert.deepEqual(await snapshot(), baseline);
});

test('manual soft hyphens and emergency word breaks work for every heading style', async () => {
  const modes = [
    { id: 'none', text: 'abcd&shy;efgh&shy;ijkl', values: ['wrap', 'none', 'normal', 'normal', 'auto'], wraps: false },
    { id: 'manual', text: 'abcd&shy;efgh&shy;ijkl', values: ['wrap', 'manual', 'normal', 'normal', 'auto'], wraps: true },
    { id: 'normal', text: 'abcdefghijkl', values: ['wrap', 'none', 'normal', 'normal', 'auto'], wraps: false },
    { id: 'anywhere', text: 'abcdefghijkl', values: ['wrap', 'none', 'anywhere', 'normal', 'auto'], wraps: true },
    { id: 'break-word', text: 'abcdefghijkl', values: ['wrap', 'none', 'break-word', 'normal', 'auto'], wraps: true },
    { id: 'break-all', text: 'abcdefghijkl', values: ['wrap', 'none', 'normal', 'break-all', 'auto'], wraps: true },
    { id: 'nowrap', text: 'abcdefghijkl', values: ['nowrap', 'none', 'anywhere', 'normal', 'auto'], wraps: false },
  ];
  const rows = await render(modes.flatMap(mode => headings.map(descriptor => fixture(mode.id,
    [heading(descriptor, mode.text), node('p')], { style: wrapTokens(mode.values) }))).join(''), {
    width: 320,
    extraCss: '[data-fixture] > :first-child { font-family:monospace; font-size:20px; line-height:26px; width:80px; }',
  });
  for (const [index, row] of rows.entries()) {
    const expected = modes.find(mode => mode.id === row.id).wraps;
    const descriptor = headings[index % headings.length];
    assert.equal(row.children[0].height > 26 + 0.08, expected,
      `${row.id} ${descriptor.className || descriptor.tag}: wraps (height ${row.children[0].height})`);
    assertHeadingChain(row);
  }
});

test('automatic hyphenation matches native CSS without assuming a language dictionary', async t => {
  const values = ['wrap', 'auto', 'normal', 'normal', '5 2 2'];
  const word = 'antidisestablishmentarianism';
  const nativeStyle = wrappingProperties.map((property, index) => `${property}:${values[index]}`).join(';');
  const rows = await render(fixture('native', [node('div', 'auto-probe', word, `lang="en" style="${nativeStyle}"`)]) +
    headings.map(descriptor => fixture(descriptor.className || descriptor.tag,
      [heading(descriptor, word, 'lang="en"')], { style: wrapTokens(values) })).join(''), {
    extraCss: '[data-fixture] > :first-child { font-family:monospace; font-size:20px; line-height:26px; width:100px; }',
  });
  const native = rows[0].children[0];
  for (const row of rows.slice(1)) {
    assert.deepEqual(row.children[0].wrapping, native.wrapping, `${row.id}: same native settings`);
    near(row.children[0].height, native.height, `${row.id}: same native automatic breaks`);
  }
  const hasDictionary = native.height > native.lineHeight + 0.08;
  await t.test('an available English dictionary produces automatic breaks', {
    skip: !hasDictionary && 'native CSS did not hyphenate: no usable English dictionary demonstrated',
  }, async () => {
    assert.ok(rows.every(row => row.children[0].height > row.children[0].lineHeight + 0.08));
    if (await page.evaluate(() => CSS.supports('hyphenate-limit-chars', '100 50 50'))) {
      await page.evaluate(() => {
        document.querySelector('.auto-probe').style.setProperty('hyphenate-limit-chars', '100 50 50');
        document.querySelectorAll('[data-fixture]').forEach(element =>
          element.style.setProperty('--t-heading-hyphenate-limit-chars', '100 50 50'));
      });
      const heights = await page.locator('[data-fixture] > :first-child').evaluateAll(elements =>
        elements.map(element => element.getBoundingClientRect().height));
      for (const height of heights) near(height, 26, 'automatic hyphenation respects character limits');
    } else {
      t.diagnostic('hyphenate-limit-chars is unsupported; native automatic hyphenation remains available');
    }
  });
});

test('all semantic heading pairs, utility pairs and mixed headings have one outgoing margin', async () => {
  const fixtures = [];
  for (const first of headingTags) {
    for (const second of headingTags) {
      fixtures.push(fixture(`${first}-${second}`, [node(first), node(second), node('p')]));
    }
  }
  for (const first of headingClasses) {
    for (const second of headingClasses) {
      fixtures.push(fixture(`${first}-${second}`, [node('div', first), node('div', second), node('p')]));
    }
    fixtures.push(fixture(`semantic-to-${first}`, [node('h2'), node('div', first), node('p')]));
    fixtures.push(fixture(`${first}-to-semantic`, [node('div', first), node('h3'), node('p')]));
  }
  fixtures.push(fixture('same-tag-utilities', [node('p', 'headline-large'), node('p', 'title-small'), node('p', 'body-medium')]));
  fixtures.push(fixture('three-heading-chain', [node('h2'), node('h3'), node('h4'), node('p')]));

  for (const width of viewports) {
    const rows = await render(fixtures.join(''), { width });
    for (const row of rows) {
      assertHeadingChain({ ...row, id: `${width}px ${row.id}` });
      near(row.children.at(-1).end, 0, `${row.id}: final paragraph is trimmed`);
    }
  }
});

test('all heading styles clear leading space on paragraphs and body utilities', async () => {
  const fixtures = [];
  for (const first of headings) {
    for (const body of [...bodies, { tag: 'p', className: 'label-medium' }]) {
      fixtures.push(fixture(`${first.tag}.${first.className}-to-${body.tag}.${body.className}`,
        [heading(first), node(body.tag, body.className)]));
    }
  }
  const rows = await render(fixtures.join(''), {
    extraCss: '@layer reset { .body-large, .body-medium, .body-small { margin-block-start: 19px; } }',
  });
  for (const row of rows) assertHeadingChain(row);
});

test('a small custom heading still owns the heading-to-paragraph gap', async () => {
  const rows = await render(fixture('small-heading', [node('h2'), node('p')]), {
    extraCss: `:root {
      --t-headline-large-min: 12px;
      --t-headline-large-max: 12px;
      --t-body-font-size-min: 16px;
      --t-body-font-size-max: 16px;
    }`,
  });
  const [row] = rows;
  near(row.children[0].fontSize, 12, 'custom heading size');
  near(row.children[1].fontSize, 16, 'custom body size');
  assertHeadingChain(row);
});

test('multiline chains keep their spacing in block, flex and grid layouts, including container gap', async () => {
  const fixtures = [];
  for (const layout of ['flow', 'flex', 'grid']) {
    for (const gap of layout === 'flow' ? [0] : [0, 12]) {
      fixtures.push(fixture(`${layout}-gap-${gap}`, [
        node('h2', '', 'A heading long enough to occupy several lines in this narrow column'),
        node('h3', '', 'A second heading that also wraps to several lines'),
        node('h4', '', 'A smaller heading that wraps as well'),
        node('p', '', 'Paragraph after the chain of headings.'),
      ], { layout, gap, style: 'width:220px' }));
    }
  }
  for (const width of viewports) {
    const rows = await render(fixtures.join(''), { width });
    for (const row of rows) {
      for (const current of row.children.slice(0, 3)) {
        assert.ok(current.height >= 2 * current.lineHeight - 0.08, `${row.id}: heading should wrap`);
      }
      assertHeadingChain({ ...row, id: `${width}px ${row.id}` });
    }
  }
});

test('trimming follows the actual last child, including sole children, rather than the last tag of each type', async () => {
  const fixtures = [
    fixture('repeated-h3-before-text', [node('h3'), node('p'), node('h3'), node('p')]),
    fixture('heading-last-child', [node('h3'), node('h3')]),
    fixture('paragraph-before-last-heading', [node('p'), node('h3'), node('p'), node('h3')]),
  ];
  for (const descriptor of [...headings, ...bodies,
    ...['large', 'medium', 'small'].map(size => ({ tag: 'div', className: `label-${size}` }))]) {
    fixtures.push(fixture(`sole-${descriptor.tag}.${descriptor.className}`, [heading(descriptor)]));
  }
  const rows = await render(fixtures.join(''));
  for (const row of rows) near(row.children.at(-1).end, 0, `${row.id}: actual last child margin`);
  const repeated = rows.find(row => row.id === 'repeated-h3-before-text');
  for (const index of [0, 2]) {
    near(repeated.children[index].end, 0.5 * repeated.children[index].lineHeight,
      `repeated h3 ${index}: margin survives before text`);
  }
  const paragraphs = rows.find(row => row.id === 'paragraph-before-last-heading');
  for (const index of [0, 2]) {
    near(paragraphs.children[index].end, 0.75 * paragraphs.children[index].lineHeight,
      `paragraph ${index}: margin survives before last heading`);
  }
});

test('custom components, labels, lists and code blocks retain their own leading space', async () => {
  const rows = await render([
    fixture('custom-component', [node('h2'), node('div', 'custom-component')]),
    fixture('label-component', [node('h2'), node('div', 'label-medium')]),
    fixture('list', [node('h2'), node('ul', 'list-medium', '<li>List item</li>')]),
    fixture('code', [node('h2'), node('pre', '', '<code>code sample</code>')],
      { style: '--t-code-block-margin:21px 0' }),
    fixture('intervening-component', [node('h2'), node('div', 'custom-component'), node('h3')]),
    fixture('wrapper', [node('h2'), node('div', 'wrapper',
      '<h3 data-nested-heading>Nested heading</h3><p data-nested-paragraph>Nested paragraph</p>')]),
  ].join(''), {
    extraCss: `@layer reset { .custom-component, .label-medium { margin-block-start: 19px; } }
      .wrapper { border: 1px solid transparent; }`,
  });
  for (const id of ['custom-component', 'label-component']) {
    const row = rows.find(row => row.id === id);
    near(row.children[1].start, 19, `${id}: component leading margin`);
  }
  const list = rows.find(row => row.id === 'list');
  near(list.children[1].start, 0.5 * list.children[1].lineHeight, 'list leading margin');
  near(rows.find(row => row.id === 'code').children[1].start, 21, 'code leading margin');
  const intervening = rows.find(row => row.id === 'intervening-component').children[2];
  near(intervening.start, 1.25 * intervening.lineHeight, 'nonadjacent heading keeps ordinary leading space');
  const nested = await page.locator('[data-nested-heading]').evaluate(element => {
    const style = getComputedStyle(element);
    return { start: parseFloat(style.marginBlockStart), lineHeight: parseFloat(style.lineHeight) };
  });
  near(nested.start, 1.25 * nested.lineHeight, 'wrapper prevents heading adjacency');
});

test('paragraph-to-paragraph spacing and text-to-heading leading space remain intact', async () => {
  const rows = await render([
    fixture('paragraphs', [node('p'), node('p'), node('p')]),
    fixture('text-to-heading', [node('p'), node('h3'), node('p')]),
  ].join(''));
  const paragraphs = rows[0];
  for (let index = 0; index < 2; index++) {
    const current = paragraphs.children[index];
    const next = paragraphs.children[index + 1];
    near(current.end, 0.75 * current.lineHeight, `paragraph ${index}: outgoing space`);
    near(next.start, next.fontSize, `paragraph ${index + 1}: native leading margin`);
    near(next.top - current.bottom, Math.max(current.end, next.start), 'paragraph margins collapse normally');
  }
  const textToHeading = rows[1].children[1];
  near(textToHeading.start, 1.25 * textToHeading.lineHeight, 'heading after text keeps ordinary leading space');
});

test('spacing tokens inherit from root, container and element and resolve lh against each heading', async () => {
  await render('');
  const defaults = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return ['--t-heading-space-before', '--t-heading-space-after'].map(name => style.getPropertyValue(name).trim());
  });
  assert.deepEqual(defaults.map(value => parseFloat(value)), [1.25, 0.5]);
  assert.ok(defaults.every(value => value.endsWith('lh')), 'default tokens use the receiving heading line height');

  const rows = await render([
    fixture('root-tokens', [node('h2'), node('h3'), node('p')]),
    fixture('container-tokens', [node('h2'), node('h3'), node('p')], {
      style: '--t-heading-space-before:1.5lh;--t-heading-space-after:0.25lh;line-height:100px',
    }),
    fixture('element-tokens', [node('h2', '', 'Heading',
      'style="--t-heading-space-before:17px;--t-heading-space-after:11px"'), node('p')], {
      style: '--t-heading-space-before:30px;--t-heading-space-after:20px',
    }),
  ].join(''), {
    extraCss: ':root { --t-heading-space-before:2lh; --t-heading-space-after:0.75lh; }',
  });
  for (const [id, beforeFactor, afterFactor] of [['root-tokens', 2, 0.75], ['container-tokens', 1.5, 0.25]]) {
    const row = rows.find(row => row.id === id);
    near(row.children[0].start, beforeFactor * row.children[0].lineHeight, `${id}: inherited before token`);
    for (let index = 0; index < 2; index++) {
      const current = row.children[index];
      const next = row.children[index + 1];
      near(current.end, afterFactor * current.lineHeight, `${id}: after token uses heading ${index} lh`);
      near(next.start, 0, `${id}: adjacency still clears leading space`);
      near(next.top - current.bottom, current.end, `${id}: actual token gap`);
    }
  }
  const element = rows.find(row => row.id === 'element-tokens').children;
  near(element[0].start, 17, 'element before token');
  near(element[0].end, 11, 'element after token');
  near(element[1].top - element[0].bottom, 11, 'element token determines actual gap');
});

test('unlayered styles and later components and utilities layers can override adjacency and end trimming', async () => {
  for (const layer of [null, 'components', 'utilities']) {
    const overrides = `.override h3 { margin-block-start:21px; margin-block-end:13px; }
      .override p { margin-block-start:17px; margin-block-end:25px; }`;
    const rows = await render([
      fixture('heading-end', [node('h2'), node('h3')], { className: 'override', layout: 'flex' }),
      fixture('paragraph-end', [node('h2'), node('h3'), node('p')], { className: 'override', layout: 'flex' }),
    ].join(''), { extraCss: layer ? `@layer ${layer} { ${overrides} }` : overrides });
    for (const row of rows) {
      const [first, second, paragraph] = row.children;
      near(second.start, 21, `${layer || 'unlayered'}: adjacency override`);
      near(second.end, 13, `${layer || 'unlayered'}: heading end override`);
      near(second.top - first.bottom, first.end + 21, `${layer || 'unlayered'}: actual custom heading gap`);
      if (paragraph) {
        near(paragraph.start, 17, `${layer || 'unlayered'}: paragraph adjacency override`);
        near(paragraph.end, 25, `${layer || 'unlayered'}: last-child trim override`);
        near(paragraph.top - second.bottom, 13 + 17, `${layer || 'unlayered'}: actual custom paragraph gap`);
      }
    }
  }
});
