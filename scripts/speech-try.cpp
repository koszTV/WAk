// Prints what WAk would hear: speech-try model hint-file threads file.wav... (16 kHz mono 16-bit). For measurements only.
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iterator>
#include <vector>
#include "../app/src/main/cpp/convert.h"
#include "../app/src/main/cpp/listen.h"

static std::string read(const char *path) { std::ifstream f(path, std::ios::binary); return {std::istreambuf_iterator<char>(f), {}}; }

int main(int argc, char **argv) {
    if (argc == 4 && std::string(argv[1]) == "--convert") return convert_model(argv[2], argv[3], [](int) { return true; }, getenv("WAK_SMALL") != nullptr) ? 0 : 1;
    whisper_log_set([](ggml_log_level, const char *, void *) {}, nullptr);
    whisper_context_params cparams = whisper_context_default_params();
    cparams.use_gpu = false;
    whisper_context *ctx = whisper_init_from_file_with_params(argv[1], cparams);
    if (!ctx) return 1;
    const std::string hint = read(argv[2]);
    for (int i = 4; i < argc; i++) {
        const std::string wav = read(argv[i]);
        const size_t at = wav.find("data") + 8;
        std::vector<float> samples;
        for (size_t p = at; p + 1 < wav.size(); p += 2) samples.push_back((int16_t) ((uint8_t) wav[p] | (uint8_t) wav[p + 1] << 8) / 32768.0f);
        Listen listen("pl", hint, atoi(argv[3]));
        if (const char *beam = getenv("WAK_BEAM")) { // 1 = greedy
            if (atoi(beam) <= 1) listen.params.strategy = WHISPER_SAMPLING_GREEDY, listen.params.greedy.best_of = 1;
            else listen.params.beam_search.beam_size = atoi(beam);
        }
        if (const char *window = getenv("WAK_WINDOW")) listen.params.audio_ctx = atoi(window);
        std::string text;
        if (whisper_full(ctx, listen.params, samples.data(), (int) samples.size()) == 0)
            for (int s = 0; s < whisper_full_n_segments(ctx); s++) text += whisper_full_get_segment_text(ctx, s);
        for (char &c : text) if (c == '\n') c = ' ';
        printf("%s\n", text.c_str());
        fflush(stdout);
    }
    whisper_free(ctx);
}
