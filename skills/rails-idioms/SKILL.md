---
name: rails-idioms
description: Use when writing or editing Rails code — models, controllers, jobs, mailers, or views. Sweep for what exists before adding anything new.
---

# Rails reuse sweep

Before adding a new scope, concern, validation, before_action, partial, or helper, spend one grep sweep for an existing one:

- Models: scopes and concerns under `app/models/concerns`, similar validations, another model owning the same noun.
- Controllers: before_actions already loading the resource, existing policies and service objects, sibling controllers' idioms.
- Views: `render` calls for existing partials, helpers matching the noun, `c-` component classes for the styling (see tailwind-components).

Reuse or extend what surfaces; create a new artifact only when nothing fits.

## The ladder

Prefer, in order: existing scope on the model, a new scope, a concern, a service object. Controllers stay thin: fetch in a before_action, decide in the model or a service, render.

## Zeitwerk and class layout (rsl, 2026-12-08)

- Config initializers cannot reference autoloadable constants — autoloads are set up after initializers run, so a bare reference crashes boot with NameError; wrap in `Rails.application.config.to_prepare` (the unifractured engine does this throughout).
- When adding files to a gem's `app/`, keep the module/class nesting literal and matching the file path — verified with `Rails.application.eager_load!` before calling it done.
- One class per file, no hiding: every class gets its own file at its nesting path — never define a class mid-file inside another class's file, and never the `class Foo; end` one-liner shape (expanded body with a why-comment instead).