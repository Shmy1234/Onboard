from typing import Any

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

from benchmark.inputs import manifest, read


class Network:
    def __init__(self, name: str, length: int) -> None:
        self.files = manifest("models.json")[name]["files"]
        self.tokenizer = Tokenizer.from_str(read(self.files["tokenizer.json"]).decode())
        self.tokenizer.no_padding()
        self.tokenizer.enable_truncation(max_length=length)

    def load(self, component: str) -> ort.InferenceSession:
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        return ort.InferenceSession(
            read(self.files[f"onnx/{component}_quantized.onnx"]),
            options,
            providers=["CPUExecutionProvider"],
        )

    def encode(self, text: str) -> dict[str, Any]:
        ids = np.array([self.tokenizer.encode(text).ids], dtype=np.int64)
        return {"input_ids": ids, "attention_mask": np.ones_like(ids)}


class Embeddings(Network):
    def __init__(self) -> None:
        super().__init__("all-MiniLM-L6-v2", 256)
        self.encoder = self.load("model")

    def vector(self, text: str) -> Any:
        feed = self.encode(text)
        feed["token_type_ids"] = np.zeros_like(feed["input_ids"])
        pooled = self.encoder.run(None, feed)[0][0].mean(axis=0)
        return pooled / np.linalg.norm(pooled)


class Reader(Network):
    def __init__(self) -> None:
        super().__init__("flan-t5-small", 512)
        self.encoder = self.load("encoder_model")
        self.decoder = self.load("decoder_model")

    def choose(self, question: str, texts: list[str]) -> tuple[int, bool]:
        labels = "ABCD"[: len(texts) + 1]
        options = [*texts, "None of these lines answers the question."]
        prompt = "Which line answers the question? " + question + "\n"
        prompt += "\n".join(f"{k}. {v[:240]}" for k, v in zip(labels, options, strict=True))
        feed = self.encode(prompt + "\nAnswer with one letter:")
        hidden = self.encoder.run(None, feed)[0]
        inputs = {
            "encoder_attention_mask": feed["attention_mask"],
            "encoder_hidden_states": hidden,
            "input_ids": np.array([[0]], dtype=np.int64),
        }
        logits = self.decoder.run(["logits"], inputs)[0][0, 0]
        scores = [float(logits[self.tokenizer.encode(k).ids[0]]) for k in labels]
        best = int(np.argmax(scores[:-1]))
        return best, scores[best] > scores[-1]
