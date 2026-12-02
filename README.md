# Formulation explorer

A front end for a take-home dataset: 25 rubber compound experiments, each with a recipe (18
ingredients and an oven temperature) and five measured properties.

**Live:** https://a4kulshr.github.io/formulation-explorer/

It answers the question a formulator brings to past data: **which experiments already meet my
targets, and what did they have in common?**

![The explorer with two targets set and two experiments picked for comparison](docs/screenshot.png)

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck, lint, tests
npm run build      # static build in dist/
```

Node 20.19 or newer.

## How it works

Every view shows the same 25 experiments. Blue ones meet every target, grey ones miss at least
one, and a yellow letter marks an experiment picked for comparison. Hovering or picking an
experiment in one view marks it in all of them.

- **Property targets** (left). A range slider per measured property, drawn under that property's
  actual values. A hollow dot is an experiment that meets every _other_ target, so it shows exactly
  what widening this one would bring back.
- **Trade-off chart.** Any two properties or ingredients against each other, with the area the
  targets rule out shaded. The axis pickers sit on the axes they control, and the chart can be
  enlarged.
- **Recipe grid.** One row per ingredient, one column per experiment, with a bar for the amount
  used. Matching experiments are grouped on the left, so an ingredient they all share is a row
  filled across that group; it is also set in bold, and one that none of them use is greyed out.
  Pick up to three experiments to read their amounts side by side.
- **Table.** All 25 experiments, sorted by how close they come, with the size of each miss.

When nothing matches, the app works out the smallest single change that would let an experiment
through and offers it as a one-click fix. When no single change is enough, it says so.

Targets, chart axes and picked experiments live in the URL, so a link reproduces them.

## What the data looks like

A few things in the dataset shaped the design:

- **Each row is a recipe.** The 18 ingredient amounts sum to 100 (99.8 to 100.2) in every
  experiment, and each experiment uses only 6 to 10 of them.
- **Zero means "not used".** For an ingredient, that is a different fact from "a small amount", so
  the recipe grid leaves the cell empty and counts usage separately. A process condition at zero is
  still a setting and is drawn as one.
- **Some ingredients are either/or choices.** Every experiment uses exactly one plasticizer and one
  curing agent. Ingredients in a group share a scale so their amounts can be compared.
- **Experiment names repeat.** `EXP_56` appears three times with different recipes, so the full key
  is the identity and the date is always shown next to the short name.
- **There are visible patterns.** For example, the four experiments with compression set under 55
  all use Plasticizer 2. Setting that target makes the Plasticizer 2 row stand out.

With 25 experiments and 19 inputs, the app shows what the experiments were and stops there. It does
not fit a model, rank ingredients by importance, or claim that an ingredient causes a result.

## Decisions

- **Targets are inclusive.** An experiment sitting exactly on a target meets it.
- **A handle at the end of its slider sets no target.** It could exclude nothing, so it is dropped
  rather than stored, which keeps "no targets" a single state.
- **Suggested fixes only count experiments with exactly one miss.** The target that rejects the
  most experiments is often not the one blocking a match. A randomised test applies every
  suggestion the way the app does and checks that it delivers the number of matches it promised.
- **Closeness uses each property's interquartile range.** Properties have different units, so a
  miss is measured against that property's spread. The full range would let Viscosity's two
  outliers shrink every other Viscosity miss. The table always shows the raw miss as well.
- **Charts are hand-written SVG and HTML.** One `DotPlot` component draws the scatterplot and all
  five target strips. D3 supplies scales, ticks and a quantile function, and never touches the DOM.
- **Libraries where they earn it.** Radix provides the range slider and the dropdown, because
  keyboard and screen-reader support for those is easy to get wrong.
- **The dataset is validated once, on load.** A missing or non-numeric value stops with a message
  naming the experiment and property, instead of drawing a wrong chart.

## Code

```
src/
  domain/        Pure TypeScript, no React. The rules, and most of the tests.
    dataset.ts     Parse and validate the JSON into columns
    model.ts       Everything derived from the dataset once: scales, groups, lookups
    spec.ts        Check experiments against targets
    relax.ts       Smallest single change when nothing matches
    dodge.ts       Beeswarm layout for the dot strips
    families.ts    Ingredient groups (the only dataset-specific knowledge)
    state.ts       Reducer for targets, axes and picked experiments
    urlState.ts    Encode and decode the view as a query string
  hooks/         useExplorer (state and derived data), useElementWidth
  components/    DotPlot, RecipeGrid and the views built on them
```

Property names, ranges, precision and slider steps are all read from the data. The one piece of
configuration is the ingredient grouping in `families.ts`, and anything it does not recognise still
appears under "Other inputs".

## Tests

`npm test` runs 105 tests. Most exercise the domain logic directly. The rest drive the app through
React Testing Library: typing targets, keyboard sliders, applying a suggested fix, picking
experiments, restoring a shared link, malformed links and malformed datasets.

jsdom has no layout, so the charts render at zero width in the app-level tests. `DotPlot` is tested
on its own at a fixed size instead, including its hit-testing.

## Not done

- The chart dots are pointer-only. The recipe grid's column headers and the table are the keyboard
  and screen-reader routes to the same data and actions.
- Experiments that land on exactly the same point in the chart cannot be told apart there. The
  tooltip says how many are hidden and points to the table.
- No brushing on the chart. Targets are set from the left panel only.
- Targets apply to measured properties, not to ingredients.
- The table's sort order and the chart's size are not part of the shared link.
