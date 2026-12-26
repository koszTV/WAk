// How WAk listens: shared by the app and by scripts/speech-try.cpp, so that the measured thing is the shipped thing.
#pragma once
#include <string>
#include "whisper.h"

struct Listen {
    std::string language, hint;
    whisper_full_params params;

    // hint: a sentence that shows what kind of talk to expect; empty = none
    Listen(std::string lang, std::string words, int threads) : language(std::move(lang)), hint(std::move(words)) {
        params = whisper_full_default_params(WHISPER_SAMPLING_BEAM_SEARCH);
        params.beam_search.beam_size = 5; // the setting the error rates were measured with
        params.language = language.c_str();
        params.n_threads = threads;
        params.no_context = true;       // one wrong sentence must not repeat itself in the next message
        params.suppress_nst = true;     // no "[music]" descriptions
        params.print_progress = params.print_realtime = params.print_special = params.print_timestamps = false;
        params.initial_prompt = hint.c_str();
        params.carry_initial_prompt = !hint.empty();
    }
    Listen(const Listen &) = delete;
};
