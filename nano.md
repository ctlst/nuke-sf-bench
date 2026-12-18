# Mistral 5 Nano with vision

[Play the Strata build](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) · [Play the llama.cpp build](https://ctlst.github.io/nuke-sf-bench/omp-nano-llama/) · [All results](https://ctlst.github.io/nuke-sf-bench/#nano-results)

On December 17, 2026 (Pacific time), OMP built two Three.js games from the same [prompt](inputs/prompt.txt), [city reference](inputs/reference-1.webp) and [meme](inputs/reference-2.webp). **Patched Strata finished in 15m 31s and llama.cpp in 46m 16s.** Prompt processing accounted for 20m 22s of the 30m 44s difference.

| [llama.cpp](https://ctlst.github.io/nuke-sf-bench/omp-nano-llama/) | [Patched Strata](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) |
| --- | --- |
| [![Dense downtown and two bridges](screenshots/omp-nano-llama.png)](https://ctlst.github.io/nuke-sf-bench/omp-nano-llama/) | [![Isometric city, waterfront piers and traffic controls](screenshots/omp-nano-strata.png)](https://ctlst.github.io/nuke-sf-bench/omp-nano-strata/) |

## Results

| Measurement | llama.cpp | Patched Strata |
| --- | ---: | ---: |
| Time to final answer | 46m 15.6s | 15m 31.3s |
| Opening prompt with both images | 91.33 s | 32.86 s |
| Total prompt processing | 1,322.46 s | 100.70 s |
| Input tokens across all calls | 2,058,266 | 1,931,282 |
| Uncached input tokens | 295,029 | 31,124 |
| Reused input | 85.67% | 98.39% |
| Largest prompt | 93,163 | 88,012 |
| Generated tokens | 63,188 | 57,361 |
| Active generation, tokens/s | 44.76 | 71.83 |
| Server decode, tokens/s | 44.76 | 71.79 |
| Whole task, tokens/s | 22.77 | 61.59 |
| Median time to first token | 2.42 s | 1.91 s |
| Model calls | 31 | 30 |
| Tool results / errors | 54 / 3 | 41 / 1 |
| Context compactions | 0 | 0 |

These were independent game builds. The 2.98× difference in elapsed time includes the agent’s tool choices, 9.2% fewer generated tokens on Strata, different prompt templates, image handling and server settings. A controlled engine comparison would require replaying identical requests.

Timing runs from the initial user message to the final assistant response, including tool execution and retries. Active generation excludes the first token and the time spent waiting for it on each call. Server decode uses the backend’s own counters. Whole-task throughput includes all generated tokens and all elapsed time. Each backend counted its own prompt tokens.

## Setup and findings

Both used NemoChonk Nano 95B-A7B Preview, the same two `MXFP4_MOE` GGUF shards and BF16 projector, OMP 18.10.3 at high effort, a single RTX 3090 24 GB limited to 220 W and an i9-12900KS. Each run started with an empty project, a cold prompt cache, a 196,608-token context per sequence and no speculative decoding or extra output cap.

- **llama.cpp** used `14e7c7ad`, three slots, FP16 KV and CPU image encoding. OMP kept the five newest images. When older images disappeared, three late requests reported zero cached tokens and took 1,058 seconds of prompt processing combined.
- **Patched Strata** used [`726e5053`](https://github.com/RubenTorney/Strata/commit/726e505378b8517a3ac7bd6ebe18269fdfa2ab6b) with local changes, one slot, BF16 KV, 14 CPU threads and 256-token prompt chunks. Strata ran text inference. A local adapter used llama.cpp’s libmtmd for GPU image projection and kept projected rows in a 512 MiB cache. The engine temporarily stored experts in unused KV space.
- **Image history mattered.** A benchmark adapter on the Strata run restored previously seen images only when the preceding conversation otherwise matched. All 29 follow-ups reused the full preceding sequence. The image cache served 113 of 121 references across eight distinct images. The first two images took 5.09 seconds to encode. The game run never needed a recurrent checkpoint rollback.
- **Separate cache check.** Editing a short suffix of an 8,567-token prompt let Strata restore an earlier recurrent state and reuse 8,438 tokens. Processing the remaining 129 tokens took 0.25 seconds. A clean pass took 13.53 seconds and returned the same answer. This check is excluded from the game times.

## Independent browser checks

Both builds rendered in WebGL, responded to camera input, showed moving vehicles and clouds, registered an impact and reset successfully. Neither produced a browser exception or console error during these checks. Both maps use simplified geography.

| Check | llama.cpp | Patched Strata |
| --- | --- | --- |
| Moving cars / boats / planes / clouds | 24 / 9 / 5 / 17 | 18 / 6 / 3 / 9 |
| Impact and reset | Detonations 00 → 01 → 00 | Buildings 77 → 57 → 77 |
| Additional controls | Pause and resume | Traffic and cloud visibility |

The published games use the generated production bundles with relative asset URLs for GitHub Pages. Screenshot labels appear only in the gallery images. [Three.js license](three-LICENSE.txt)
