---
name: styleguide
description: Use when writing or refreshing a project's UI style guide — extracting the design language from the built styling code into guide docs.
---

# Style guide extraction

The styling code is the source of truth for VALUES; the guide references it rather than duplicating it. A guide rule must be a rule — applicable to unnamed cases — not a description of one built page.

## Workflow

1. Read the styling code first: stylesheets, component classes, Tailwind config, view helpers. Values come from here, never from memory or old mocks.
2. Screenshot the key surfaces of the built app; the guide describes what exists.
3. Extract, each as its own section: palette-with-roles (not raw swatch lists — what each color is FOR), type-as-voices (each family/size paired with the role it speaks), spacing, shapes (radii, borders, shadows), the component-class inventory, idioms (recurring structural patterns worth naming), motion scope, and empty + error states.
4. Write in the house shape: frontmatter, lean sections, one sentence per line, executable rules.
5. Split by subject into multiple files with an index README when the guide outgrows one file.
6. Verify every rule against an artifact — a built component, a screenshot, a stylesheet line. Mark design-intent-unbuilt explicitly where the intent predates the build.
7. Declare precedence at the top: built state > guide > old mocks.

## The no-token-layer escape hatch

If the project has no token layer, extracting one IS the first deliverable — the guide's palette/spacing/shape sections become the token file, and the guide then references it.

## Maintenance law

Update the guide in the same act as the change that contradicts it. Date-stamp decisions. Ephemeral briefs (per-task) stay separate from the graduated guide; a brief's settled decisions graduate into the guide, never linger as a second source. When a guide and an old mock conflict, flag it — never resolve it silently.
