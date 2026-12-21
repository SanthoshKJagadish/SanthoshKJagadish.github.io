---
title: "I ran an LLM on my own Mac Studio, and watched it make things up"
date: 2026-12-21
categories: [GenAI, Local LLMs]
tags: [ollama, hallucination, grounding, latency]
excerpt: "A small local model confidently invented a product. Then the same model got it right, 4× faster. What changed is the most important lesson for anyone deploying AI on company data."
---

I lead teams that build data and AI platforms. This month I set up a home AI lab, a Mac Studio (M5 Max, 128 GB of memory) running open-source models locally with [Ollama](https://ollama.com), to go hands-on with the technology my teams work on every day.

My very first test taught me the most important lesson in enterprise AI.

## The setup

Ollama runs models locally and serves them over a simple API. Getting a first model running took three commands:

    brew install ollama
    brew services start ollama
    ollama run llama3.2 --verbose

Llama 3.2 is a small model from Meta (about 3 billion parameters, a roughly 2 GB download). The `--verbose` flag prints performance statistics after every answer, which turned out to be just as interesting as the answers.

## The question

I asked it something current:

> Can you tell me what is Meta Muse in 5 points, explaining why I should use it?

It answered instantly and confidently, with five well-written points about Meta Muse being an **"AI-driven brain-sensing headband"** with neurofeedback training and VR integration.

None of that is true. [Meta Muse](https://about.fb.com/news/2026/09/introducing-muse) is a personal AI agent Meta launched in September 2026. The model had been trained before it existed, so it blended things it *had* seen (a real brain-sensing headband called Muse, and Meta's VR work) into fluent fiction.

That's a **hallucination**: output that sounds right but isn't supported by facts. Three things made it likely:

1. **Knowledge cutoff.** The model can't know about anything after its training data ends.
2. **It doesn't know what it doesn't know.** It predicts plausible next words; it has no built-in sense of "I've never heard of this."
3. **My question assumed an answer.** "Explain why I should use it" pushes the model to produce something rather than say "I don't know."

## The fix: grounding

I started a fresh session and gave the *same model* the facts, with one instruction:

> Use only the facts below. If something isn't in the facts, say "I don't know based on the facts provided."
>
> Facts: Meta Muse is a personal AI agent launched by Meta in September 2026. It is powered by the Muse Spark model. Each user gets a private cloud virtual machine, and a separate Sentinel agent must approve actions like sending emails or making purchases.
>
> Question: What is Meta Muse, in 3 points? Does it support Android?

This time every point was accurate, and it ended with:

> I don't know based on the facts provided whether Meta Muse supports Android.

Same model, same machine. The only thing that changed was **the context I gave it.** That's grounding, and it's the core idea behind retrieval-augmented generation (RAG).

## What the numbers showed

| | Hallucinated answer | Grounded answer |
|---|---|---|
| Output length | 392 tokens | 66 tokens |
| Time reading the prompt | 0.12 s | 0.20 s |
| Time writing the answer | 2.30 s | 0.37 s |
| **Total** | **2.43 s** | **0.58 s** |

Two things stood out:

- **About 95% of the first answer's time was spent writing**, not reading. Models read your prompt in parallel but write their answer one token at a time, so **output length drives latency.** The grounded answer was 4× faster largely because it was short and to the point.
- **Prompt caching happened automatically.** In the first session, 404 of 434 input tokens were reused from earlier in the conversation: a 93% cache hit rate. Repeated context is cheap if it comes first and stays identical.

## What this means for leaders deploying AI

1. **A bigger or "smarter" model isn't the fix for wrong answers. Grounding is.** Give the model your data, and tell it to admit what it doesn't know.
2. **Lowering "temperature" doesn't prevent hallucination.** It makes answers more consistent, not more true. A model can be confidently wrong every time.
3. **Ask for short answers.** It's faster *and* cheaper, and users read them anyway.
4. **For analytics, let the database do the math.** Compute KPIs in SQL, and let the model explain them.

I'll be writing up more experiments from my home lab, next on temperature and prompt caching, with real numbers each time.