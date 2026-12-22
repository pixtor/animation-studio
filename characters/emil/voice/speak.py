"""Озвучка Эмиля из локального профиля Qwen3-TTS. См. README.md."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
CFG = json.loads((HERE / "voice.json").read_text(encoding="utf-8"))
PACK = HERE / "emil.safetensors"
REFS = HERE / "references"
VERSION = "emil-qwen3-12hz-1"


def local_model(location):
    """Only use an installed model from a directory on this machine."""
    folder = Path(location)
    if not (folder / "config.json").is_file():
        raise SystemExit("Укажи папку модели через --model или EMIL_TTS_MODEL.")
    info = json.loads((folder / "config.json").read_text(encoding="utf-8"))
    if (info.get("tts_model_size"), info.get("tts_model_type"), info.get("tokenizer_type")) != (
        "0b6", "base", "qwen3_tts_tokenizer_12hz"
    ):
        raise SystemExit("Для этого профиля нужна модель " + CFG["model"])
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(4)
    if not torch.cuda.is_available():
        raise SystemExit("Для запуска этого варианта нужен PyTorch с CUDA и доступная видеокарта.")
    dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    return Qwen3TTSModel.from_pretrained(
        str(folder.resolve()), device_map="cuda:0", dtype=dtype,
        attn_implementation="sdpa", local_files_only=True,
    )


def create(model):
    import numpy as np
    import soundfile as sf
    from safetensors.torch import save

    tensors = {}
    meta = {"format_id": VERSION, "model": CFG["model"], "name": CFG["name"]}
    for style in CFG["styles"]:
        source = REFS / (style + ".wav")
        transcript = source.with_suffix(".txt").read_text(encoding="utf-8").strip()
        audio, sr = sf.read(source, dtype="float32")
        if sr != CFG["sample_rate"] or audio.ndim != 1 or not np.isfinite(audio).all() or not transcript:
            raise SystemExit("Проверь образец и текст " + style)
        item, = model.create_voice_clone_prompt(
            ref_audio=(audio, sr), ref_text=transcript, x_vector_only_mode=False
        )
        tensors[style + ".ref_code"] = item.ref_code.detach().cpu().contiguous()
        tensors[style + ".ref_spk_embedding"] = item.ref_spk_embedding.detach().cpu().contiguous()
        meta[style + ".text"] = transcript
        meta[style + ".wav_hash"] = hashlib.sha256(source.read_bytes()).hexdigest()
    blob = save(tensors, metadata=meta)
    with PACK.open("xb") as f:
        f.write(blob)
    print(PACK, len(blob), "bytes")


def read_profile(style):
    from safetensors import safe_open
    if not PACK.is_file():
        raise SystemExit("Верни локальный emil.safetensors или собери его из references через --build.")
    with safe_open(str(PACK), framework="pt", device="cpu") as f:
        meta = f.metadata()
        if meta["format_id"] != VERSION or meta["model"] != CFG["model"]:
            raise SystemExit("Формат профиля и модель из voice.json не совпадают.")
        code = f.get_tensor(style + ".ref_code")
        speaker = f.get_tensor(style + ".ref_spk_embedding")
        if code.ndim != 2 or speaker.ndim != 1 or not meta[style + ".text"].strip():
            raise SystemExit("Повреждён профиль " + style)
        return code, speaker, meta


def check():
    for style in CFG["styles"]:
        code, speaker, meta = read_profile(style)
        wav = REFS / (style + ".wav")
        if wav.exists():
            if hashlib.sha256(wav.read_bytes()).hexdigest() != meta[style + ".wav_hash"]:
                raise SystemExit("Изменился WAV " + style)
            if wav.with_suffix(".txt").read_text(encoding="utf-8").strip() != meta[style + ".text"]:
                raise SystemExit("Изменился текст " + style)
        print(style, tuple(code.shape), tuple(speaker.shape), "OK")


def finish(audio, sr):
    """Light noise reduction and levelling as in the saloon session."""
    import numpy as np
    from scipy import ndimage as ndi, signal as sg
    y = sg.sosfilt(sg.butter(3, 83, fs=sr, btype="high", output="sos"), audio)
    _, _, spec = sg.stft(y, sr, nperseg=600, noverlap=480)
    mag = abs(spec)
    floor = np.quantile(mag, .16, axis=1)[:, None]
    avg = ndi.gaussian_filter(mag, (1.1, 1.66))
    mask = np.clip(1 - (1.61 * floor / (avg + 1e-8)) ** 2, .095, 1.)
    _, denoised = sg.istft(spec * ndi.gaussian_filter(mask, (1.35, 1.65)), sr, nperseg=600, noverlap=480)
    y = denoised[:len(y)]
    envelope = np.sqrt(np.maximum(0, ndi.uniform_filter1d(y*y, 525)))
    peak = np.quantile(envelope, .944)
    gate = ndi.gaussian_filter1d(np.clip((envelope / (peak + 1e-7) - .022) * 8, 0, 1), 238)
    y *= .175 + .825 * gate
    voiced = np.flatnonzero(envelope > max(.0001, .055 * peak))
    if not voiced.size or not np.isfinite(y).all():
        raise SystemExit("Пустой дубль. Попробуй другое значение --seed.")
    y = y[max(0, voiced[0] - int(.078*sr)):voiced[-1] + int(.13*sr)]
    env = np.sqrt(np.maximum(0, ndi.uniform_filter1d(y*y, 930)))
    y /= max(.0005, np.quantile(env, .884))
    env = np.sqrt(np.maximum(0, ndi.uniform_filter1d(y*y, 1040)))
    y *= .206 / np.maximum(.706, env) ** .47
    y += sg.sosfilt(sg.butter(2, (1640,4800), btype="band", fs=sr, output="sos"), y) * .107
    y = .89 * np.tanh(y / .89)
    y[:85] *= np.linspace(0, 1, 85)
    y[-494:] *= np.linspace(1, 0, 494) ** 1.39
    return sg.resample_poly(y, CFG["output_rate"], sr)


def speak(model, text, style, seed, output):
    import torch
    import soundfile as sf
    from qwen_tts.inference.qwen3_tts_model import VoiceClonePromptItem

    code, speaker, meta = read_profile(style)
    prompt = VoiceClonePromptItem(
        ref_code=code.to("cuda:0"), ref_spk_embedding=speaker.to("cuda:0"),
        x_vector_only_mode=False, icl_mode=True, ref_text=meta[style + ".text"],
    )
    torch.manual_seed(seed)
    with torch.inference_mode():
        audio, sr = model.generate_voice_clone(
            text=text, language=CFG["language"], voice_clone_prompt=[prompt],
            max_new_tokens=max(95, 2 * len(text)), **CFG["generation"],
        )
    wave = finish(audio[0], sr)
    result = io.BytesIO()
    sf.write(result, wave, CFG["output_rate"], format="WAV", subtype="PCM_24")
    output.parent.mkdir(exist_ok=True, parents=True)
    with output.open("xb") as f:
        f.write(result.getvalue())
    print(style, "seed", seed, "duration", round(len(wave)/CFG["output_rate"], 3), output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--text", help="Одна короткая реплика")
    action.add_argument("--check", action="store_true", help="Проверить сохранённые данные")
    action.add_argument("--build", action="store_true", help="Собрать профиль из references")
    parser.add_argument("--model", default=os.environ.get("EMIL_TTS_MODEL", str(Path(sys.prefix) / "model")))
    parser.add_argument("--style", choices=CFG["styles"], default=CFG["default_style"])
    parser.add_argument("--seed", type=int)
    parser.add_argument("--out", type=Path, help="Путь для новой записи WAV")
    args = parser.parse_args()
    if args.check:
        return check()
    if args.build:
        if PACK.exists():
            parser.error("Профиль уже сохранён. Для проверки используй --check.")
        create(local_model(args.model))
        return check()
    if not args.text.strip():
        parser.error("Нужен текст реплики.")
    seed = args.seed if args.seed is not None else CFG["styles"][args.style]["seeds"][0]
    tag = hashlib.sha256(args.text.encode("utf-8")).hexdigest()[:10]
    output = args.out or HERE / "takes" / f"{args.style}-{seed}-{tag}.wav"
    if output.suffix.lower() != ".wav":
        parser.error("Выбери расширение .wav.")
    if output.exists():
        parser.error("Файл уже есть. Укажи новое имя через --out или смени --seed.")
    if not PACK.is_file():
        parser.error("Сначала восстанови emil.safetensors или выполни --build.")
    speak(local_model(args.model), args.text.strip(), args.style, seed, output)


if __name__ == "__main__":
    main()
