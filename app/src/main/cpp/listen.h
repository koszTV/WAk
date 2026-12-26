// How WAk listens: shared by the app and by scripts/speech-try.cpp, so that the measured thing is the shipped thing.
#pragma once
#include <algorithm>
#include <cmath>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>
#include "whisper.h"

// Words the model hesitates about ("górna" or "gówno"). When what it is writing could become one of them,
// the pieces that lead there get a little more weight. Text is compared as bytes, so it does not matter
// how the model cuts a word into pieces.
struct Expected {
    struct Step { std::string before; std::vector<whisper_token> next; bool first; };
    std::vector<Step> steps;
    float first = 0, inside = 0;

    void add(whisper_context *ctx, const std::vector<std::string> &words) {
        std::unordered_map<std::string, whisper_token> pieces;
        for (whisper_token id = 0; id < whisper_token_eot(ctx); id++) pieces.emplace(whisper_token_to_str(ctx, id), id);
        std::unordered_map<std::string, size_t> known;
        for (const auto &raw : words) for (const std::string &word : {" " + raw, " " + capital(raw)})
            for (size_t at = 0; at < word.size(); at++) {
                const std::string before = word.substr(0, at);
                auto found = known.emplace(before, steps.size());
                if (found.second) steps.push_back({before, {}, at == 0});
                auto &next = steps[found.first->second].next;
                for (size_t n = 1; at + n <= word.size(); n++) {
                    if (at == 0 && n == 1) continue; // a lone space says nothing
                    auto piece = pieces.find(word.substr(at, n));
                    if (piece != pieces.end() && std::find(next.begin(), next.end(), piece->second) == next.end()) next.push_back(piece->second);
                }
            }
    }

    static std::string capital(std::string word) {
        if (!word.empty() && word[0] >= 'a' && word[0] <= 'z') word[0] -= 32;
        return word;
    }

    static void weigh(whisper_context *ctx, whisper_state *, const whisper_token_data *tokens, int count, float *logits, void *data) {
        const auto &self = *(const Expected *) data;
        std::string tail;
        for (int i = std::max(0, count - 12); i < count; i++) if (tokens[i].id < whisper_token_eot(ctx)) tail += whisper_token_to_str(ctx, tokens[i].id);
        const Step *best = nullptr;
        for (const auto &step : self.steps) // the longest beginning that is already written
            if (step.before.size() <= tail.size() && tail.compare(tail.size() - step.before.size(), std::string::npos, step.before) == 0 &&
                (!best || step.before.size() > best->before.size())) best = &step;
        if (!best) return;
        const float weight = best->first ? self.first : self.inside;
        if (weight > 0) for (whisper_token id : best->next) logits[id] += weight;
    }
};

struct Listen {
    std::string language, prompt;
    Expected expected;
    whisper_full_params params;

    // hint: introduction, words separated by commas, weight at the beginning of a word, weight inside it; one per line
    Listen(whisper_context *ctx, std::string lang, const std::string &hint, int threads) : language(std::move(lang)) {
        std::istringstream in(hint);
        std::string words, a, b, word;
        std::getline(in, prompt); std::getline(in, words); std::getline(in, a); std::getline(in, b);
        params = whisper_full_default_params(WHISPER_SAMPLING_BEAM_SEARCH);
        params.beam_search.beam_size = 5; // the setting the error rates were measured with
        params.language = language.c_str();
        params.n_threads = threads;
        params.no_context = true;       // one wrong sentence must not repeat itself in the next message
        params.suppress_nst = true;     // no "[music]" descriptions
        params.print_progress = params.print_realtime = params.print_special = params.print_timestamps = false;
        params.initial_prompt = prompt.c_str();
        params.carry_initial_prompt = !prompt.empty();
        std::vector<std::string> list;
        for (std::istringstream s(words); std::getline(s, word, ',');) if (!word.empty()) list.push_back(word);
        expected.first = weight(a); expected.inside = weight(b);
        if (!list.empty() && (expected.first > 0 || expected.inside > 0)) {
            expected.add(ctx, list);
            params.logits_filter_callback = Expected::weigh;
            params.logits_filter_callback_user_data = &expected;
        }
    }
    Listen(const Listen &) = delete;

    static float weight(const std::string &text) {
        const float v = std::strtof(text.c_str(), nullptr);
        return std::isfinite(v) ? std::clamp(v, 0.0f, 10.0f) : 0.0f;
    }
};
