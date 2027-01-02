// The published speech models are packed in a way for which processors of phones have no quick instructions.
// This rewrites the same weights: 5 bits "q5_0" -> 4 bits "q4_0", 6 bits "q5_1" -> 8 bits "q8_0".
// Measured on an ARM server (scripts/speech-speed.py), a 9 s message: accurate 25.9 s -> 7.9 s with 8.3 -> 9.5 % wrong words,
// fast 6.4 s -> 2.7 s with 19.3 -> 18.5 %. 8 bits for the accurate one: 8.8 s and 8.5 %, but 0.4 GB more memory.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <functional>
#include <memory>
#include <string>
#include <vector>
#include "ggml.h"

inline bool convert_model(const char *from, const char *to, const std::function<bool(int)> &go_on) {
    using File = std::unique_ptr<FILE, int (*)(FILE *)>;
    File in(fopen(from, "rb"), fclose), out(fopen(to, "wb"), fclose);
    if (!in || !out) return false;
    fseek(in.get(), 0, SEEK_END);
    const int64_t size = ftell(in.get());
    fseek(in.get(), 0, SEEK_SET);
    bool ok = true;
    auto take = [&](void *data, size_t n) { if (ok && n && fread(data, 1, n, in.get()) != n) ok = false; return ok; };
    auto put = [&](const void *data, size_t n) { if (ok && n && fwrite(data, 1, n, out.get()) != n) ok = false; return ok; };
    std::vector<char> buffer;
    auto copy = [&](int64_t n) { if (n < 0 || n > size) return ok = false; buffer.resize((size_t) n); return take(buffer.data(), (size_t) n) && put(buffer.data(), (size_t) n); };

    int32_t head[12]; // magic, 10 sizes, kind of weights
    if (!take(head, sizeof head) || (uint32_t) head[0] != 0x67676d6c) return false;
    ggml_type old_type, new_type;
    switch (head[11] % 1000) {
        case 8: old_type = GGML_TYPE_Q5_0; new_type = GGML_TYPE_Q4_0; head[11] = head[11] / 1000 * 1000 + 2; break;
        case 9: old_type = GGML_TYPE_Q5_1; new_type = GGML_TYPE_Q8_0; head[11] = head[11] / 1000 * 1000 + 7; break;
        default: return false;
    }
    put(head, sizeof head);
    int32_t mel[2], words = 0;
    if (!take(mel, sizeof mel) || !put(mel, sizeof mel) || !copy((int64_t) mel[0] * mel[1] * 4)) return false;
    if (!take(&words, 4) || !put(&words, 4)) return false;
    for (int32_t i = 0; i < words; i++) { uint32_t n; if (!take(&n, 4) || !put(&n, 4) || !copy(n)) return false; }

    const auto *traits = ggml_get_type_traits(old_type);
    std::vector<float> plain;
    std::vector<char> packed;
    uint32_t dice = 1;
    int64_t position = ftell(in.get());
    while (ok && position < size) {
        int32_t info[3], shape[4] = {1, 1, 1, 1}; // dimensions, length of the name, type
        if (!take(info, sizeof info) || info[0] < 1 || info[0] > 4 || info[2] < 0 || info[2] >= GGML_TYPE_COUNT || !take(shape, 4 * (size_t) info[0])) return false;
        const int64_t rows = (int64_t) shape[1] * shape[2] * shape[3], width = shape[0];
        if (width < 1 || rows < 1) return false;
        const auto type = (ggml_type) info[2];
        if (type == old_type) info[2] = new_type;
        put(info, sizeof info); put(shape, 4 * (size_t) info[0]);
        copy(info[1]);
        if (type != old_type) copy((int64_t) ggml_row_size(type, width) * rows);
        else {
            if (width % ggml_blck_size(old_type) || width % ggml_blck_size(new_type)) return false;
            const size_t old_row = ggml_row_size(old_type, width), new_row = ggml_row_size(new_type, width);
            constexpr int64_t STEP = 256;
            for (int64_t row = 0; ok && row < rows; row += STEP) {
                const int64_t n = std::min(STEP, rows - row);
                buffer.resize(old_row * n); plain.resize(width * n); packed.resize(new_row * n);
                if (!take(buffer.data(), buffer.size())) break;
                for (int64_t r = 0; r < n; r++) traits->to_float(buffer.data() + r * old_row, plain.data() + r * width, width);
                if (new_type == GGML_TYPE_Q4_0) for (size_t b = 0; b < plain.size(); b += 32) { // every other value lies exactly between two steps;
                    // always rounding those the same way turned the text into nonsense, so chance decides
                    float top = 0;
                    for (int i = 0; i < 32; i++) top = std::max(top, std::fabs(plain[b + i]));
                    for (int i = 0; i < 32; i++) { dice = dice * 1664525u + 1013904223u; plain[b + i] += (dice >> 31 ? 1e-3f : -1e-3f) * top; }
                }
                ggml_quantize_chunk(new_type, plain.data(), packed.data(), 0, n, width, nullptr);
                put(packed.data(), packed.size());
            }
        }
        position = ftell(in.get());
        if (!go_on((int) (position * 100 / size))) return false;
    }
    if (!ok || position != size || fflush(out.get()) != 0) return false;
    return true;
}
