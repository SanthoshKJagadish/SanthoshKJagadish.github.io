---
published: false
title: "ROUGE and BLEU: what word-overlap scores can and can't tell you about AI answers"
excerpt: "Two of the oldest AI quality metrics, explained with one worked example. Plus the trap: a wrong answer that scores 0.86, and a right one that scores 0.13."
project: llm-evaluation
tags: [evaluation, observability, enterprise AI]
---

In [my last post](/blog/my-local-llm-made-things-up/) I listed the main ways teams evaluate AI answers. One of them, **reference matching**, came with a name I've since been asked about more than any other: ROUGE. This post explains it properly, along with its older sibling BLEU, using one small example you can check by hand. Then it shows where these scores belong in an enterprise AI platform, and where they don't.

## The idea in one sentence

Both ROUGE and BLEU compare an AI's answer with a **reference answer** written by a person, and count **how many words they share**. More shared words, higher score. That's it.

To make it concrete, imagine an analytics assistant summarizing a KPI. The reference answer is:

<div class="overlap">
<p class="ov-label">Reference (written by a person)</p>
<p class="ov-row"><span>europe</span> <span>revenue</span> <span>grew</span> <span>8</span> <span>percent</span> <span>in</span> <span>q3</span></p>
</div>

And here are three answers the AI might give. Highlighted words also appear in the reference.

<div class="overlap">
<p class="ov-label">A · reordered, and correct</p>
<p class="ov-row"><span class="hit">revenue</span> <span class="hit">in</span> <span class="hit">europe</span> <span class="hit">grew</span> <span class="hit">8</span> <span class="hit">percent</span> <span class="miss">in</span> <span class="hit">q3</span></p>
<p class="ov-label">B · reworded, and correct</p>
<p class="ov-row"><span class="miss">european</span> <span class="miss">sales</span> <span class="miss">were</span> <span class="miss">up</span> <span class="miss">eight</span> <span class="hit">percent</span> <span class="miss">last</span> <span class="miss">quarter</span></p>
<p class="ov-label">C · one word changed, and wrong</p>
<p class="ov-row"><span class="hit">europe</span> <span class="hit">revenue</span> <span class="miss">fell</span> <span class="hit">8</span> <span class="hit">percent</span> <span class="hit">in</span> <span class="hit">q3</span></p>
</div>

A and B are both right. C says revenue *fell*, which is the opposite of the truth. Keep that in mind as we score them.

<i class="fas fa-flask"></i> **From the lab:** "in" appears twice in answer A but only once in the reference, so it only counts once. Every overlap metric does this **clipping**, so an answer can't score well by repeating a matching word.
{: .notice--info}

## ROUGE: how much of the right answer did the AI cover?

ROUGE was introduced in 2004 to grade automatic summaries. The name stands for *Recall-Oriented Understudy for Gisting Evaluation*, and "recall-oriented" is the key: its first question is **how much of the reference made it into the answer**. Modern tools report recall, precision and their balance (the F1 score), and the F1 is the number people usually quote.

### ROUGE-1: single words

Count the shared words, then divide two ways. For answer A:

- **Recall** = shared words ÷ words in the reference = 7 ÷ 7 = **1.00**. Everything in the reference was covered.
- **Precision** = shared words ÷ words in the answer = 7 ÷ 8 = **0.88**. One word (the second "in") was extra.
- **F1** = the balance of the two = 2 × (1.00 × 0.88) ÷ (1.00 + 0.88) = **0.93**.

### ROUGE-2: pairs of words

Single words ignore order: "revenue grew" and "grew revenue" look identical. ROUGE-2 counts **pairs of neighbouring words** instead, which rewards answers that keep phrases intact.

The reference has 6 pairs: *europe revenue, revenue grew, grew 8, 8 percent, percent in, in q3*. Answer A has 7 pairs, and 4 of them match: *grew 8, 8 percent, percent in, in q3*. That gives recall 4 ÷ 6 = 0.67, precision 4 ÷ 7 = 0.57, and **F1 = 0.62**. Lower than ROUGE-1, because A broke up "europe revenue".

### ROUGE-L: the longest shared sequence

ROUGE-L finds the **longest run of words that appear in the same order** in both, even with gaps between them. For answer A it's *revenue … grew 8 percent in q3*, 6 words long. Recall 6 ÷ 7, precision 6 ÷ 8, **F1 = 0.80**. It rewards keeping the overall structure, without demanding exact phrases.

## BLEU: how much of the AI's answer was on target?

BLEU is two years older, from 2002, and was built to grade **machine translation**. It flips ROUGE's question around: it is **precision-oriented**, asking how much of the *AI's* wording also appears in the reference.

It works in three steps:

1. **Measure precision at four sizes:** single words, pairs, triples and runs of four. For answer A that's 7 of 8, 4 of 7, 3 of 6 and 2 of 5, or 0.88, 0.57, 0.50 and 0.40.
2. **Combine them with a geometric mean** (multiply the four, then take the fourth root). For A: 0.88 × 0.57 × 0.50 × 0.40 = 0.10, and the fourth root of 0.10 is **0.56**.
3. **Apply a brevity penalty.** A precision score alone could be gamed by answering in two safe words, so BLEU cuts the score when the answer is shorter than the reference. A is longer, so no penalty: **BLEU = 0.56**.

<i class="fas fa-flask"></i> **From the lab:** the geometric mean is why BLEU is harsh on single sentences. If *any* of the four precisions is zero, the product is zero. Answer B shares no word pairs with the reference, so its raw BLEU is **0**. Tools apply a small "smoothing" adjustment to avoid this, which gives B 0.06. BLEU was designed to be averaged over thousands of sentences, not read one sentence at a time.
{: .notice--info}

## The scorecard, and the trap

Here are all three answers, scored with the standard Python libraries (rouge-score and sacrebleu):

| Answer | Correct? | ROUGE-1 | ROUGE-2 | ROUGE-L | BLEU |
|---|---|---|---|---|---|
| A · reordered | Yes | 0.93 | 0.62 | 0.80 | 0.56 |
| B · reworded | Yes | 0.13 | 0.00 | 0.13 | 0.06 |
| C · one word changed | **No** | 0.86 | 0.67 | 0.86 | 0.49 |

Read the last two rows again. **The wrong answer scores 0.86. The right one scores 0.13.** Answer C even beats the correct answer A on ROUGE-2, because it kept the phrase "europe revenue".

That is the whole lesson in one table. ROUGE and BLEU measure **wording, not meaning and not truth**. They can't tell "grew" from "fell", and they can't tell that "european sales were up eight percent last quarter" says the same thing as the reference.

<i class="fas fa-building"></i> **To the platform:** never put a ROUGE or BLEU score on an executive dashboard as a measure of "accuracy". A single word, such as *grew* versus *fell*, or *approved* versus *rejected*, can flip a business decision while barely moving the score. Treat these metrics as **change detectors**, not truth detectors.
{: .notice--primary}

## ROUGE and BLEU side by side

| | ROUGE | BLEU |
|---|---|---|
| **Main question** | How much of the reference did the answer cover? (recall) | How much of the answer is backed by the reference? (precision) |
| **Built for** | Summaries (2004) | Machine translation (2002) |
| **Variants** | ROUGE-1, ROUGE-2, ROUGE-L, and others | Usually one score combining 1- to 4-word matches |
| **Penalizes** | Leaving things out | Adding words not in the reference, and answers that are too short |
| **Best read** | Per answer, or averaged | Averaged over a large test set |
| **Shared blind spot** | Synonyms, paraphrases, and facts that are wrong but worded similarly | The same |

## Where they fit in an AI platform

Both metrics need a **reference answer**, and that decides where they live. In production nobody has written the correct answer to a live user's question, so ROUGE and BLEU sit almost entirely in **offline evaluation**: the tests you run before a change goes live.

<figure class="diagram">
<svg viewBox="-34 0 800 440" role="img" aria-labelledby="dg-title dg-desc" xmlns="http://www.w3.org/2000/svg">
<title id="dg-title">Where ROUGE and BLEU fit in an AI evaluation architecture</title>
<desc id="dg-desc">Offline, a golden dataset runs through the model, and answers are scored in three tiers: lexical (ROUGE, BLEU), semantic (embedding similarity) and judgement (LLM-as-judge, human review), feeding a release gate. Online, production traces are sampled and scored without references, feeding dashboards and alerts.</desc>
<defs><marker id="dg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="dg-arrowhead"/></marker></defs>
<text x="0" y="18" class="dg-lane">OFFLINE · before a change goes live</text>
<rect x="0" y="32" width="130" height="64" rx="8" class="dg-box"/>
<text x="65" y="58" class="dg-t">Golden dataset</text>
<text x="65" y="76" class="dg-s">questions +</text>
<text x="65" y="90" class="dg-s">reference answers</text>
<rect x="160" y="32" width="120" height="64" rx="8" class="dg-box"/>
<text x="220" y="58" class="dg-t">Model + prompt</text>
<text x="220" y="76" class="dg-s">new version</text>
<rect x="310" y="32" width="90" height="64" rx="8" class="dg-box"/>
<text x="355" y="68" class="dg-t">Answers</text>
<line x1="130" y1="64" x2="158" y2="64" class="dg-line" marker-end="url(#dg-arrow)"/>
<line x1="280" y1="64" x2="308" y2="64" class="dg-line" marker-end="url(#dg-arrow)"/>
<line x1="400" y1="64" x2="428" y2="64" class="dg-line" marker-end="url(#dg-arrow)"/>
<rect x="430" y="28" width="190" height="56" rx="8" class="dg-hl"/>
<text x="525" y="50" class="dg-t">1 · Lexical</text>
<text x="525" y="70" class="dg-s">ROUGE · BLEU · every run</text>
<rect x="430" y="92" width="190" height="48" rx="8" class="dg-box"/>
<text x="525" y="112" class="dg-t">2 · Semantic</text>
<text x="525" y="129" class="dg-s">embedding similarity</text>
<rect x="430" y="148" width="190" height="48" rx="8" class="dg-box"/>
<text x="525" y="168" class="dg-t">3 · Judgement</text>
<text x="525" y="185" class="dg-s">LLM-as-judge · human review</text>
<line x1="620" y1="112" x2="648" y2="112" class="dg-line" marker-end="url(#dg-arrow)"/>
<rect x="650" y="72" width="110" height="80" rx="8" class="dg-box"/>
<text x="705" y="102" class="dg-t">Release gate</text>
<text x="705" y="120" class="dg-s">ship only if no</text>
<text x="705" y="134" class="dg-s">score regresses</text>
<line x1="0" y1="232" x2="760" y2="232" class="dg-div"/>
<text x="0" y="262" class="dg-lane">ONLINE · in production, no reference answer</text>
<rect x="0" y="276" width="130" height="56" rx="8" class="dg-box"/>
<text x="65" y="300" class="dg-t">User questions</text>
<text x="65" y="318" class="dg-s">live traffic</text>
<rect x="160" y="276" width="120" height="56" rx="8" class="dg-box"/>
<text x="220" y="300" class="dg-t">Traces</text>
<text x="220" y="318" class="dg-s">e.g. LangSmith</text>
<rect x="310" y="276" width="90" height="56" rx="8" class="dg-box"/>
<text x="355" y="300" class="dg-t">Sample</text>
<text x="355" y="318" class="dg-s">a % of runs</text>
<rect x="430" y="270" width="190" height="68" rx="8" class="dg-box"/>
<text x="525" y="294" class="dg-t">Reference-free checks</text>
<text x="525" y="312" class="dg-s">faithfulness · LLM-as-judge</text>
<text x="525" y="327" class="dg-s">user feedback</text>
<rect x="650" y="276" width="110" height="56" rx="8" class="dg-box"/>
<text x="705" y="300" class="dg-t">Dashboards</text>
<text x="705" y="318" class="dg-s">and alerts</text>
<line x1="130" y1="304" x2="158" y2="304" class="dg-line" marker-end="url(#dg-arrow)"/>
<line x1="280" y1="304" x2="308" y2="304" class="dg-line" marker-end="url(#dg-arrow)"/>
<line x1="400" y1="304" x2="428" y2="304" class="dg-line" marker-end="url(#dg-arrow)"/>
<line x1="620" y1="304" x2="648" y2="304" class="dg-line" marker-end="url(#dg-arrow)"/>
<path d="M705,332 L705,400 L-18,400 L-18,64 L-3,64" class="dg-dash" marker-end="url(#dg-arrow)"/>
<text x="345" y="422" class="dg-s">Failures found in production become new golden test cases</text>
</svg>
<figcaption>ROUGE and BLEU (highlighted) are the cheap first tier of offline evaluation. Online, where there's no reference answer, teams rely on reference-free checks instead.</figcaption>
</figure>

Reading the diagram from left to right:

- **Offline, three tiers of scoring.** Every time a prompt, model or retrieval setting changes, the new version answers a fixed **golden dataset** of questions with known good answers. Tier 1, **lexical** scoring (comparing words, which is what ROUGE and BLEU do), runs on every change because it costs almost nothing. Tier 2, **embedding similarity**, turns each answer into a list of numbers that captures its meaning and compares those instead of the words, so it would have scored answer B highly. Tier 3, **LLM-as-judge** (a second AI model grading answers against a rubric) and **human review**, is the most expensive and the only tier that reliably catches answer C's wrong fact.
- **The release gate.** The change ships only if no score drops against the last approved version. A sudden fall in ROUGE is a cheap, early alarm that something changed in the output.
- **Online, no reference.** Live questions have no answer key, so production monitoring uses **reference-free** checks: faithfulness to the retrieved documents, LLM-as-judge on a sample of **traces** (the recorded steps of each request: the question, the documents retrieved, every model call and the final answer), and user feedback.
- **The loop back.** When production finds a bad answer, it becomes a new test case in the golden dataset, so the same mistake is caught offline next time.

<i class="fas fa-building"></i> **To the platform:** the leadership decision isn't "ROUGE or LLM-as-judge?". It's **how to layer cheap and expensive checks** so you get fast feedback on every change without paying for a judge model on every run. A sensible default: lexical metrics on every commit (each saved change to code or prompts), semantic similarity on every release candidate (a version being prepared to ship), LLM-as-judge plus human review on a hand-picked set of the most important questions, and reference-free monitoring in production.
{: .notice--primary}

## When to use them, and when not to

**Good fits:**
- **Summaries and translations** with a stable, known-good reference, which is what they were built for.
- **Regression testing:** spotting that outputs changed after a prompt or model update.
- **Templated or extractive answers**, where the right wording really is fixed, such as pulling a clause from a contract.

**Poor fits:**
- **Open-ended answers**, where many wordings are equally right.
- **Factual correctness**, as answer C shows.
- **Chat and agent behaviour**, where there's no single reference to compare against.

## Try it yourself

Everything in this post comes from a few lines of Python. Install the two libraries the scores came from:

    pip install rouge-score sacrebleu

Then run:

```python
from rouge_score import rouge_scorer
import sacrebleu

reference = "europe revenue grew 8 percent in q3"
answers = {
    "A reordered":  "revenue in europe grew 8 percent in q3",
    "B reworded":   "european sales were up eight percent last quarter",
    "C wrong fact": "europe revenue fell 8 percent in q3",
}

scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"])
for name, answer in answers.items():
    r = scorer.score(reference, answer)
    bleu = sacrebleu.sentence_bleu(answer, [reference]).score / 100
    print(f"{name:13} ROUGE-1 {r['rouge1'].fmeasure:.2f}  "
          f"ROUGE-2 {r['rouge2'].fmeasure:.2f}  "
          f"ROUGE-L {r['rougeL'].fmeasure:.2f}  BLEU {bleu:.2f}")
```

Try your own pairs, especially two sentences that mean the same thing in different words, and two that look alike but mean opposite things. The gap between the score and the truth is the most useful thing these metrics can teach.

## The takeaway

ROUGE asks *"did the answer cover the reference?"* BLEU asks *"is the answer backed by the reference?"* Both are fast, cheap and repeatable, and both are blind to meaning. Use them as the first, cheapest layer of an evaluation stack, a tripwire that tells you *something changed*. Then let semantic and judgement-based checks tell you whether the change was *right*.
