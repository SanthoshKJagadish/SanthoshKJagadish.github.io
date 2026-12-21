---
title: "I ran an AI model on my own computer, and watched it make things up"
date: 2026-12-21
categories: [GenAI, Local LLMs]
tags: [ollama, hallucination, grounding, latency, evaluation]
excerpt: "A small AI model confidently invented a product. Then the same model got it right, 4× faster. Here's what changed, explained simply, and what it means for anyone building AI into an enterprise platform."
---

I lead teams that build data and AI platforms used by tens of thousands of people. This month I set up a home AI lab to go hands-on with the technology my teams work with every day.

*This is part of **Lab to Platform**: experiments from my home AI lab, explained simply, then translated into what they mean for leaders building AI at enterprise scale.*

My very first experiment taught me the most important lesson in enterprise AI.

## The setup

I installed [Ollama](https://ollama.com) on a Mac Studio (M5 Max, 128 GB of memory) and downloaded Llama 3.2, a small open-source model from Meta. Three commands:

    brew install ollama
    brew services start ollama
    ollama run llama3.2 --verbose

<i class="fas fa-flask"></i> **From the lab:** an AI model like Llama is just a large file of numbers it learned during training, about 2 GB for this small one. On its own, the file does nothing. Ollama is the program that loads it into memory, runs it, and lets you ask it questions. Think of the model as the knowledge and Ollama as the engine that puts it to work.
{: .notice--info}

<i class="fas fa-building"></i> **To the platform:** every enterprise faces the same three-way choice. **Hosted APIs** (Claude, GPT, Gemini) give the best quality with no hardware, billed per use. **Self-hosted at scale** (on your own GPUs) gives control over data and cost at high volume. **Local** (like this setup) is ideal for learning, prototyping and sensitive experiments. Most mature platforms end up using more than one, routing each request to the right option.
{: .notice--primary}

## The question that went wrong

I asked something current:

> Can you tell me what is Meta Muse in 5 points, explaining why I should use it?

It answered instantly and confidently, with five well-written points describing Meta Muse as an **"AI-driven brain-sensing headband"** with neurofeedback training and VR integration.

None of it is true. [Meta Muse](https://about.fb.com/news/2026/09/introducing-muse) is a personal AI agent Meta launched in September 2026.

<i class="fas fa-flask"></i> **From the lab:** this is called a **hallucination**: an answer that sounds right but isn't. The model was trained before Meta Muse existed, so it had never heard of it. But AI models don't know what they don't know. They generate the most *plausible-sounding* words. It had seen a real headband called "Muse" and knew Meta makes VR headsets, so it blended the two into a confident, fluent fiction. My question made it worse: "explain why I should use it" assumed the thing existed.
{: .notice--info}

<i class="fas fa-building"></i> **To the platform:** hallucination isn't a bug you can patch out of a model. It's how these models work. In an enterprise, a confident wrong answer about a KPI, a policy or a customer is a business risk, not a curiosity. So the question for a platform leader isn't "which model never hallucinates?" (none do). It's "**how do we design the system so answers come from our data, and the model admits when it doesn't know?**"
{: .notice--primary}

## The fix: give it the facts

I started a fresh session and gave the *same model* the facts, with one instruction:

> Use only the facts below. If something isn't in the facts, say "I don't know based on the facts provided."
>
> Facts: Meta Muse is a personal AI agent launched by Meta in September 2026. It is powered by the Muse Spark model. Each user gets a private cloud virtual machine, and a separate Sentinel agent must approve actions like sending emails or making purchases.
>
> Question: What is Meta Muse, in 3 points? Does it support Android?

Every point was now accurate, and it ended with:

> I don't know based on the facts provided whether Meta Muse supports Android.

<i class="fas fa-flask"></i> **From the lab:** same model, same computer. The only change was **what I gave it to read.** This is called **grounding**: instead of answering from its memory, the model answers from facts you provide, and says so when the facts run out. It's the difference between asking someone to recall a report from memory and handing them the report.
{: .notice--info}

<i class="fas fa-building"></i> **To the platform:** grounding at scale is called **RAG** (retrieval-augmented generation). For each question, the platform finds the relevant documents or data and hands them to the model along with the question. Three design decisions matter most: **retrieve only what the user is allowed to see** (permissions apply before the AI ever reads anything), **compute numbers in the database, not the model** (models are unreliable at arithmetic), and **make "I don't know" an acceptable answer** in both the product and the prompt.
{: .notice--primary}

## How I measured it

AI metrics fall into four families, each answering a different question:

| Family | The question it answers |
|---|---|
| **Quality** | Is the answer right, and does it behave the way we want? |
| **Performance** | How fast is it, and where does the time go? |
| **Cost** | What does each answer cost to produce? |
| **Reliability** | Does it work every time, under real load? |

For a first experiment I measured quality and performance.

### Quality: was it right?

I scored both answers by hand against Meta's announcement:

| Check | Hallucinated answer | Grounded answer |
|---|---|---|
| **Factual accuracy:** points supported by the source | 0 of 5 | 3 of 3 |
| **Admits unknowns:** says "I don't know" when it should | No | Yes (Android) |
| **Coverage:** provided facts that made it into the answer | n/a | 3 of 4 |

### How do you evaluate AI answers? The main methods

I graded two answers by hand. That works for two answers, but not for two thousand. Here are the main ways teams evaluate AI quality, from simplest to most scalable.

<i class="fas fa-flask"></i> **From the lab:** evaluating an AI is like grading exams. You can have an expert read every paper (accurate but slow), check answers against an answer key (fast but rigid), check simple rules like "did they show their work" (cheap and automatic), or train a teaching assistant to grade using your rubric (fast, but you need to check the assistant's grading). Real teams use a mix.
{: .notice--info}

| Method | How it works | Strengths | Weaknesses | Best for |
|---|---|---|---|---|
| **Human review** | People read answers and score them against a rubric | Most accurate; catches nuance | Slow, expensive; graders disagree | Setting the quality bar; spot-checking samples |
| **Reference matching** | Compare the answer to a known correct answer (exact match, or word-overlap scores like ROUGE) | Fast, cheap, repeatable | Penalizes correct answers worded differently | Short factual answers, data extraction |
| **Rule-based checks** | Code checks for specific things: valid JSON, required fields present, numbers match the database, "I don't know" when expected | Instant, deterministic, free | Only catches what you thought to check | Format, safety rules, numeric accuracy |
| **LLM-as-a-judge** | A second AI model scores answers using your rubric, or picks the better of two answers (pairwise) | Scales to thousands; handles open-ended answers | Has biases (favors longer answers, the first option, its own style); must be checked against humans | Ongoing quality scoring across large test sets |
| **RAG-specific metrics** | Checks whether the answer is supported by the retrieved documents (**faithfulness**), answers the question (**relevance**), and whether retrieval found the right documents (**context precision and recall**) | Pinpoints *where* a grounded system fails: retrieval or generation | Needs labelled documents and questions | Any system that answers from your data |
| **Golden datasets** | A fixed set of questions with expected answers, run automatically on every change | Catches regressions before users do | Must be maintained as the product evolves | The "test suite" for prompts, models and data |
| **Production feedback** | Thumbs up/down, A/B tests, task success, escalations to humans | Measures real-world value | Slow, noisy, after the fact | Validating that offline scores match user experience |
| **Red-teaming** | Deliberately try to break it: misleading questions, jailbreaks, prompt injection | Finds failures normal tests miss | Needs creativity and ongoing effort | Safety and security before launch |
| **Public benchmarks** | Standard exams like MMLU that compare models in general | Quick way to shortlist models | Don't reflect *your* data, users or tasks | Early model selection only |

**How my experiment maps to these:** my three checks were a tiny **human review** with a rubric. "Factual accuracy" is what RAG teams call **faithfulness** (is every claim supported by the source?). "Admits unknowns" is an **abstention** check, which could easily be automated as a **rule-based check**. "Coverage" is a simple form of **completeness**.

<i class="fas fa-building"></i> **To the platform:** don't pick one method; **layer them by cost and speed.** Run cheap **rule-based checks** on every change. Run an **LLM judge over a golden dataset** before every release. Have humans **review a weekly sample** to keep the judge honest. And track **production feedback** to confirm offline scores match what users experience. Most importantly, write the eval *before* you build the feature: a golden dataset is effectively the product specification for an AI system. And never choose a model from public benchmarks alone. Test it on your own questions and your own data.
{: .notice--primary}

### Performance: where did the time go?

<i class="fas fa-flask"></i> **From the lab:** an AI model handles every question in two phases. First it **reads** your whole question at once, which is fast. Then it **writes** its answer **one word-piece at a time**, because each piece depends on the ones before it, which is slow. Those word-pieces are called **tokens**; in English, a token is about three-quarters of a word. Almost every speed metric comes from these two phases.
{: .notice--info}

| Metric | What it means | Hallucinated | Grounded |
|---|---|---|---|
| Tokens read | Size of the input, including chat history | 434 | 120 |
| Tokens reused (cache) | Input the model had already processed and reused | 404 | 0 |
| Tokens written | Length of the answer | 392 | 66 |
| Reading time | Time to process the input | 0.12 s | 0.20 s |
| Writing time | Time to produce the answer | 2.30 s | 0.37 s |
| **Time to first token** | How long before the user sees anything | ≈ 0.12 s | ≈ 0.21 s |
| **Writing speed** | Tokens written per second | 170 | 177 |
| **Cache hit rate** | Share of input reused instead of re-read | 93% | 0% |
| **Total time** | Start to last word | **2.43 s** | **0.58 s** |

Three things stood out:

1. **The length of the answer drives the wait.** The first answer spent about 95% of its time writing. The grounded one was 4× faster mostly because it was short.
2. **Reuse is automatic and powerful.** In the first session, 404 of 434 input tokens were reused from earlier in the conversation, a technique called **prompt caching**. Only 30 had to be read fresh.
3. **Small samples mislead.** The reading speed looked slow only because so few new tokens were read that fixed overhead dominated. With long inputs, reading runs in the thousands of tokens per second.

<i class="fas fa-building"></i> **To the platform:** these become your service-level metrics. **Time to first token** is what users feel; **streaming** the answer as it's written makes even long answers feel fast. **Answer length** is your biggest lever on both speed and cost, so design prompts and interfaces for concise answers. **Cache hit rate** belongs on your operations dashboard: put the instructions and reference material that every request shares at the *start* of the prompt so they can be reused, and alert when the hit rate drops.
{: .notice--primary}

### What I didn't measure (yet), and why

A good evaluation is as clear about its limits as its results:

| Metric | What it would tell you | Why not yet |
|---|---|---|
| **Latency percentiles (p50 / p95 / p99)** | Typical and worst-case waits. p95 = 95% of requests are faster than this | Needs hundreds of runs, not two |
| **Concurrent throughput** | Total speed when many users ask at once | One user on a home machine; needs a load test |
| **Memory footprint** | How much memory a model needs, which decides what fits | This model is tiny; it matters for large models |
| **Quantization impact** | How compressing a model changes speed, memory and quality | My next experiment |
| **Cost per request** | Dollars per answer | Local models have no per-use bill; I'll compare with hosted APIs |
| **Automated quality scoring** | LLM-as-a-judge and rule-based checks across a golden dataset (see the methods above) | One question is easy to grade by hand; automation pays off at dozens of questions |
| **Consistency** | Whether the same question gets the same answer every time | Needs repeated runs; coming soon |
| **Safety and robustness** | Resistance to misleading or malicious prompts | A topic of its own, for when I build agents |
| **Reliability** | Error rates, timeouts, availability | Matters in production, not a lab |

<i class="fas fa-building"></i> **To the platform:** in production, your **eval suite** becomes as important as your test suite. Every change to a prompt, model or data source should run against it before it ships. Put **quality scores, p95 latency and cost per request** on one dashboard, because quality, speed and cost always trade off against each other.
{: .notice--primary}

## What I'd tell any leader deploying AI on company data

1. **A smarter model isn't the fix for wrong answers. Grounding is.** Answers should come from your data, not the model's memory.
2. **Make "I don't know" a feature.** A model that admits gaps is more trustworthy than one that always answers.
3. **Let the database do the math.** Compute numbers in SQL; let the AI explain them.
4. **Design for short answers.** They're faster, cheaper, and more likely to be read.
5. **Write your evals first, and layer them.** Rules on every change, an AI judge before every release, humans on a sample, and real-user feedback in production.

## What's next

Next in **Lab to Platform**: I'll test **consistency**, what happens when you ask the same question repeatedly at different "temperature" settings, and then **prompt caching** on long documents. Real numbers each time.