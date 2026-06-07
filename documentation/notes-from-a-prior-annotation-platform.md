---
title: "External Notes — Lessons from a Prior Human-Annotation Platform"
tags: ["notes", "quality", "external"]
category: "Notes"
isPublished: false
---

# External notes: lessons from a prior RLHF human-annotation platform

> **Context.** These are observer notes contributed by an external engineer
> (Will Hill) who evaluated Sandpiper during the Gates EdTech AI R&D Hackathon
> and has separately built a **human-annotation platform for RLHF preference
> data**. That other system is a private project and is intentionally not named
> here; the notes below are generalized so the *ideas* transfer without exposing
> anything proprietary. They are framed as suggestions for Sandpiper, not claims
> about it.

## The mirror-image framing

Sandpiper and the prior platform solve the same problem from opposite ends:

- **Sandpiper:** *LLMs* annotate transcripts against a codebook; *humans* provide
  ground truth; disagreements resolved by **LLM adjudication**.
- **The prior platform:** *humans* annotate (preference judgments); *gold items +
  inter-annotator agreement* provide quality signal; disagreements resolved by
  **trust-weighted consensus**.

Because they mirror each other, the prior platform invested heavily in exactly the
places Sandpiper currently treats as uniform. Five transferable ideas follow.

## 1. Weight annotators by *measured* reliability, not uniformly

Sandpiper's evaluation and adjudication treat all runs — and all uploaded human
annotations — as equal-weight ground truth. The prior platform learned that
annotator reliability varies enormously, and made it a first-class signal:

- Each annotator carries a **measured trust tier** derived from two inputs:
  accuracy on known-answer items, and historical agreement with peers.
- That tier then does two things: **weights their vote** in consensus/tie-breaks,
  and **routes** which items they see.

**For Sandpiper:** when multiple human annotators (or multiple LLM runs) feed an
evaluation or adjudication, weighting them by a measured reliability score —
rather than treating every label as equally authoritative — produces a better
consensus and a more honest κ. This is especially relevant for the human
"ground truth," which is currently assumed correct.

## 2. Invisible inline gold for *continuous* calibration

Sandpiper measures accuracy against **batch** human annotations uploaded
alongside a run. The prior platform instead mixed **known-answer "gold" items
invisibly into each annotator's normal stream**:

- The annotator can't tell a gold item from a real one, so it can't be gamed.
- It yields a **continuous, rolling** accuracy signal rather than a one-time
  batch comparison.
- A short **gold-only onboarding set** seeds an initial quality score before the
  annotator touches real data.

**For Sandpiper:** injecting sessions/utterances with known labels into LLM runs
(and into human-annotation tasks) would give continuous validation of both model
drift and annotator reliability, not just a point-in-time evaluation.

## 3. Make quality an *actuator*, not just a report

Sandpiper's Evaluation tab is a high-quality **read-out** (κ heatmap, P/R/F1).
The prior platform closed the loop: measured quality actively **routed work** and
**gated dataset export**. Its export pipeline was an explicit
`extract → aggregate → filter → project → emit` flow where low-quality or
low-agreement records are filtered *before* emit.

**For Sandpiper:** feeding evaluation results back into (a) which sessions get
re-run or sent to adjudication, and (b) which annotations are eligible for export,
turns the metrics from informational into operational.

## 4. Schema-versioned export that carries provenance

The prior platform's key insight on the data product: a lab pays for
**judgment + rationale + provenance + quality traveling together**, not a
flattened label CSV. Its export kept a **normalized, schema-versioned record** at
the core, so every datapoint knows who produced it, at what trust tier, under
which prompt/codebook version, and with what agreement score.

**For Sandpiper:** the CSV/JSON download is convenient but flattens provenance.
A schema-versioned export record (annotation + source utterance + prompt version +
model + evaluation score) would make Sandpiper output directly lab-consumable and
auditable.

## 5. Low-effort / uniform-label detection

The prior platform flags annotators whose outputs are suspiciously uniform (e.g.
always choosing the same side) as a distinct quality signal, separate from
accuracy. It cheaply catches inattentive or automated behavior.

**For Sandpiper:** an analogous check on uploaded human annotations (and even on
LLM runs that collapse to a single label) would catch degenerate inputs before
they distort agreement metrics.

## What Sandpiper does *better* (so the learning is two-way)

- **LLM adjudication with rationale** over the original content is more principled
  than pure statistical majority vote, and it distinguishes an *ambiguous item*
  from *inattentive annotators* — something purely statistical consensus can't do.
- **Chance-corrected agreement (Cohen's κ)** is implemented properly; many
  human-annotation systems (including the prior one's v1) ship a naive agreement
  ratio that overstates reliability.
- **Prompt/codebook versioning + Run Sets** for A/B-ing annotation quality is a
  clean abstraction worth emulating on the human side.

_Contributed 2026-06-07 as external hackathon feedback. Not an official NTO
document._
