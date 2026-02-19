# BAGEL Usage Guide

This guide walks you through every step needed to set up and run BAGEL — from installation to running inference for image generation, editing, and understanding.

---

## Table of Contents

1. [Requirements](#requirements)
2. [Installation](#installation)
3. [Downloading the Model](#downloading-the-model)
4. [Loading the Model](#loading-the-model)
5. [Running Inference](#running-inference)
   - [Text-to-Image Generation](#1-text-to-image-generation)
   - [Text-to-Image with Chain-of-Thought](#2-text-to-image-with-chain-of-thought-think)
   - [Image Editing](#3-image-editing)
   - [Image Editing with Think](#4-image-editing-with-think)
   - [Visual Understanding (VQA)](#5-visual-understanding-vqa)
6. [Inference Hyperparameters](#inference-hyperparameters)
7. [Troubleshooting](#troubleshooting)

---

## Requirements

- Python 3.10+
- CUDA-capable GPU
  - Single GPU: at least **40 GB VRAM** (e.g. A100 80 GB fits on one GPU)
  - Multi-GPU: supported automatically via `accelerate`
- CUDA 12.x recommended

---

## Installation

```bash
git clone https://github.com/bytedance-seed/BAGEL.git
cd BAGEL

# Create and activate a conda environment
conda create -n bagel python=3.10 -y
conda activate bagel

# Install dependencies
pip install -r requirements.txt
```

> **Note:** `flash_attn` requires a compatible CUDA toolkit. If installation fails, try:
> ```bash
> pip install flash-attn --no-build-isolation
> ```

---

## Downloading the Model

Use the `huggingface_hub` library to download the pretrained checkpoint:

```python
from huggingface_hub import snapshot_download

save_dir = "/path/to/save/BAGEL-7B-MoT"  # Change this to your preferred path
repo_id = "ByteDance-Seed/BAGEL-7B-MoT"
cache_dir = save_dir + "/cache"

snapshot_download(
    cache_dir=cache_dir,
    local_dir=save_dir,
    repo_id=repo_id,
    local_dir_use_symlinks=False,
    resume_download=True,
    allow_patterns=["*.json", "*.safetensors", "*.bin", "*.py", "*.md", "*.txt"],
)
```

This will download all necessary model weights and configuration files.

---

## Loading the Model

All inference examples are provided in [`inference.ipynb`](inference.ipynb). Below is the full model initialization code you can also use in a Python script:

```python
import os
import torch
from accelerate import infer_auto_device_map, load_checkpoint_and_dispatch, init_empty_weights

from data.transforms import ImageTransform
from data.data_utils import pil_img2rgb, add_special_tokens
from modeling.bagel import (
    BagelConfig, Bagel, Qwen2Config, Qwen2ForCausalLM,
    SiglipVisionConfig, SiglipVisionModel
)
from modeling.qwen2 import Qwen2Tokenizer
from modeling.autoencoder import load_ae

model_path = "/path/to/BAGEL-7B-MoT"  # Set this to your download path

# --- Config setup ---
llm_config = Qwen2Config.from_json_file(os.path.join(model_path, "llm_config.json"))
llm_config.qk_norm = True
llm_config.tie_word_embeddings = False
llm_config.layer_module = "Qwen2MoTDecoderLayer"

vit_config = SiglipVisionConfig.from_json_file(os.path.join(model_path, "vit_config.json"))
vit_config.rope = False
vit_config.num_hidden_layers -= 1

vae_model, vae_config = load_ae(local_path=os.path.join(model_path, "ae.safetensors"))

config = BagelConfig(
    visual_gen=True,
    visual_und=True,
    llm_config=llm_config,
    vit_config=vit_config,
    vae_config=vae_config,
    vit_max_num_patch_per_side=70,
    connector_act='gelu_pytorch_tanh',
    latent_patch_size=2,
    max_latent_size=64,
)

# --- Initialize model with empty weights ---
with init_empty_weights():
    language_model = Qwen2ForCausalLM(llm_config)
    vit_model = SiglipVisionModel(vit_config)
    model = Bagel(language_model, vit_model, config)
    model.vit_model.vision_model.embeddings.convert_conv2d_to_linear(vit_config, meta=True)

# --- Tokenizer and transforms ---
tokenizer = Qwen2Tokenizer.from_pretrained(model_path)
tokenizer, new_token_ids, _ = add_special_tokens(tokenizer)

vae_transform = ImageTransform(1024, 512, 16)
vit_transform = ImageTransform(980, 224, 14)

# --- Load weights across GPUs ---
max_mem_per_gpu = "40GiB"  # Adjust to your GPU memory

device_map = infer_auto_device_map(
    model,
    max_memory={i: max_mem_per_gpu for i in range(torch.cuda.device_count())},
    no_split_module_classes=["Bagel", "Qwen2MoTDecoderLayer"],
)

same_device_modules = [
    'language_model.model.embed_tokens', 'time_embedder', 'latent_pos_embed',
    'vae2llm', 'llm2vae', 'connector', 'vit_pos_embed'
]
first_device = device_map.get(same_device_modules[0], "cuda:0")
for k in same_device_modules:
    device_map[k] = first_device

model = load_checkpoint_and_dispatch(
    model,
    checkpoint=os.path.join(model_path, "ema.safetensors"),
    device_map=device_map,
    offload_buffers=True,
    dtype=torch.bfloat16,
    force_hooks=True,
    offload_folder="/tmp/offload",
)
model = model.eval()

# --- Create inferencer ---
from inferencer import InterleaveInferencer

inferencer = InterleaveInferencer(
    model=model,
    vae_model=vae_model,
    tokenizer=tokenizer,
    vae_transform=vae_transform,
    vit_transform=vit_transform,
    new_token_ids=new_token_ids,
)
```

---

## Running Inference

### 1. Text-to-Image Generation

```python
inference_hyper = dict(
    cfg_text_scale=4.0,
    cfg_img_scale=1.0,
    cfg_interval=[0.4, 1.0],
    timestep_shift=3.0,
    num_timesteps=50,
    cfg_renorm_min=1.0,
    cfg_renorm_type="global",
)

prompt = "A futuristic cityscape at sunset with flying cars and neon lights."

output = inferencer(text=prompt, **inference_hyper)
output['image'].save("output_t2i.png")
```

---

### 2. Text-to-Image with Chain-of-Thought (Think)

The model reasons about the image before generating it, which improves quality on complex prompts.

```python
inference_hyper = dict(
    max_think_token_n=1000,
    do_sample=False,
    cfg_text_scale=4.0,
    cfg_img_scale=1.0,
    cfg_interval=[0.4, 1.0],
    timestep_shift=3.0,
    num_timesteps=50,
    cfg_renorm_min=1.0,
    cfg_renorm_type="global",
)

prompt = "a car made of small cars"

output = inferencer(text=prompt, think=True, **inference_hyper)
print("Model reasoning:", output['text'])
output['image'].save("output_t2i_think.png")
```

---

### 3. Image Editing

Provide a source image and a text instruction describing the desired change.

```python
from PIL import Image

inference_hyper = dict(
    cfg_text_scale=4.0,
    cfg_img_scale=2.0,
    cfg_interval=[0.0, 1.0],
    timestep_shift=3.0,
    num_timesteps=50,
    cfg_renorm_min=1.0,
    cfg_renorm_type="text_channel",
)

image = Image.open("test_images/women.jpg")
prompt = "She boards a modern subway, quietly reading a folded newspaper, wearing the same clothes."

output = inferencer(image=image, text=prompt, **inference_hyper)
output['image'].save("output_edit.png")
```

> **Tip:** For editing, `cfg_img_scale` controls how much the original image is preserved. Higher values (e.g. `2.0`) keep more of the original content.

---

### 4. Image Editing with Think

```python
from PIL import Image

inference_hyper = dict(
    max_think_token_n=1000,
    do_sample=False,
    cfg_text_scale=4.0,
    cfg_img_scale=2.0,
    cfg_interval=[0.0, 1.0],
    timestep_shift=3.0,
    num_timesteps=50,
    cfg_renorm_min=0.0,
    cfg_renorm_type="text_channel",
)

image = Image.open("test_images/octupusy.jpg")
prompt = "Could you display the sculpture that takes after this design?"

output = inferencer(image=image, text=prompt, think=True, **inference_hyper)
print("Model reasoning:", output['text'])
output['image'].save("output_edit_think.png")
```

---

### 5. Visual Understanding (VQA)

Ask questions about an image. The model returns a text answer.

```python
from PIL import Image

inference_hyper = dict(
    max_think_token_n=1000,
    do_sample=False,
)

image = Image.open("test_images/meme.jpg")
prompt = "Can you explain what's happening in this image?"

output = inferencer(image=image, text=prompt, understanding_output=True, **inference_hyper)
print(output['text'])
```

---

## Inference Hyperparameters

| Parameter | Description | Typical Value |
|---|---|---|
| `cfg_text_scale` | Text guidance strength. `1.0` = disabled. | `4.0–8.0` |
| `cfg_img_scale` | Image preservation strength. `1.0` = disabled. | `1.0–2.0` |
| `cfg_interval` | Fraction of steps where CFG is applied. | `[0.4, 1.0]` (T2I), `[0.0, 1.0]` (Edit) |
| `timestep_shift` | Higher = more steps on layout; lower = more steps on details. | `3.0` |
| `num_timesteps` | Total denoising steps. | `50` |
| `cfg_renorm_min` | Min value for CFG-Renorm. `1.0` = disabled. | `0.0–1.0` |
| `cfg_renorm_type` | Renorm method: `global` (T2I), `text_channel` (Editing). | `global` or `text_channel` |
| `max_think_token_n` | Max reasoning tokens (only when `think=True`). | `1000` |

---

## Troubleshooting

**Edited images appear blurry:**
- Switch `cfg_renorm_type` to `"global"`
- Decrease `cfg_renorm_min` (try `0.0`)
- Decrease `cfg_text_scale`

**Out of GPU memory:**
- Reduce `max_mem_per_gpu` to fit your hardware
- Use multiple GPUs by making sure `torch.cuda.device_count() > 1`
- Reduce `num_timesteps` (e.g. to `30`) for faster, lower-memory runs

**Model generates low-quality images:**
- Increase `cfg_text_scale` (try `6.0–8.0`)
- Increase `num_timesteps` to `50` or higher
- For complex prompts, enable `think=True`

**`flash_attn` installation fails:**
```bash
pip install flash-attn --no-build-isolation
```

---

For more details, see the full [README](README.md), [TRAIN.md](TRAIN.md), and [EVAL.md](EVAL.md), or open [`inference.ipynb`](inference.ipynb) for interactive examples.
