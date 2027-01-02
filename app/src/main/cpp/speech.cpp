// Thin bridge to whisper.cpp. Text is returned as raw bytes: a Polish letter may be split
// between two pieces, so it must be joined before it is read as UTF-8.
#include <jni.h>
#include <algorithm>
#include <atomic>
#include <string>
#include <vector>
#include "ggml-backend.h"
#include "convert.h"
#include "listen.h"

static std::atomic<bool> stop_requested{false};
static std::atomic<bool> stop_convert{false};

struct Listener { JNIEnv *env; jobject target; jmethodID progress; std::string text; int last = -1; };

static jbyteArray bytes_of(JNIEnv *env, const std::string &text) {
    jbyteArray out = env->NewByteArray((jsize) text.size());
    if (out) env->SetByteArrayRegion(out, 0, (jsize) text.size(), (const jbyte *) text.data());
    return out;
}

static void report(Listener *l, int percent) {
    if (l->env->ExceptionCheck()) return;
    jbyteArray text = bytes_of(l->env, l->text);
    if (!text) return;
    l->env->CallVoidMethod(l->target, l->progress, percent, text);
    l->env->DeleteLocalRef(text);
}

extern "C" JNIEXPORT jlong JNICALL
Java_com_wak_app_SpeechNative_open(JNIEnv *env, jobject, jstring model, jstring libraries) {
    static bool ready = false;
    if (!ready) {
        const char *dir = env->GetStringUTFChars(libraries, nullptr);
        ggml_backend_load_all_from_path(dir);
        env->ReleaseStringUTFChars(libraries, dir);
        ready = ggml_backend_dev_by_type(GGML_BACKEND_DEVICE_TYPE_CPU) != nullptr;
        if (!ready) return 0;
    }
    whisper_log_set([](ggml_log_level, const char *, void *) {}, nullptr);
    whisper_context_params params = whisper_context_default_params();
    params.use_gpu = false;
    const char *path = env->GetStringUTFChars(model, nullptr);
    whisper_context *ctx = nullptr;
    try { ctx = whisper_init_from_file_with_params(path, params); } catch (...) {} // no memory: an answer, not a crash
    env->ReleaseStringUTFChars(model, path);
    return (jlong) ctx;
}

extern "C" JNIEXPORT void JNICALL
Java_com_wak_app_SpeechNative_close(JNIEnv *, jobject, jlong handle) {
    if (handle) whisper_free((whisper_context *) handle);
}

extern "C" JNIEXPORT void JNICALL
Java_com_wak_app_SpeechNative_stop(JNIEnv *, jobject) { stop_requested = true; }

extern "C" JNIEXPORT void JNICALL
Java_com_wak_app_SpeechNative_arm(JNIEnv *, jobject) { stop_requested = false; }

extern "C" JNIEXPORT jbyteArray JNICALL
Java_com_wak_app_SpeechNative_run(JNIEnv *env, jobject, jlong handle, jbyteArray pcm, jstring language, jstring hint, jint threads, jobject target) {
    auto *ctx = (whisper_context *) handle;
    if (!ctx) return nullptr;
    Listener listener{env, target, env->GetMethodID(env->GetObjectClass(target), "onSpeech", "(I[B)V"), {}};
    if (!listener.progress) return nullptr;

    const char *lang = env->GetStringUTFChars(language, nullptr), *words = env->GetStringUTFChars(hint, nullptr);
    Listen listen(lang, words, threads);
    env->ReleaseStringUTFChars(language, lang);
    env->ReleaseStringUTFChars(hint, words);
    whisper_full_params &params = listen.params;
    params.progress_callback_user_data = params.new_segment_callback_user_data = &listener;
    params.progress_callback = [](whisper_context *, whisper_state *, int percent, void *data) {
        auto *l = (Listener *) data;
        if (percent == l->last) return;
        l->last = percent;
        report(l, std::clamp(percent, 0, 100));
    };
    params.new_segment_callback = [](whisper_context *, whisper_state *state, int fresh, void *data) {
        auto *l = (Listener *) data;
        const int count = whisper_full_n_segments_from_state(state);
        for (int i = std::max(0, count - fresh); i < count; i++) l->text += whisper_full_get_segment_text_from_state(state, i);
        report(l, std::max(l->last, 0));
    };
    params.abort_callback = [](void *) { return stop_requested.load(); };

    // 16-bit samples of the sender's voice become numbers outside the Java heap.
    std::vector<int16_t> raw((size_t) env->GetArrayLength(pcm) / 2);
    env->GetByteArrayRegion(pcm, 0, (jsize) raw.size() * 2, (jbyte *) raw.data());
    std::vector<float> samples(raw.size());
    for (size_t i = 0; i < raw.size(); i++) samples[i] = raw[i] / 32768.0f;
    std::vector<int16_t>().swap(raw);
    int result = -1;
    try { result = whisper_full(ctx, params, samples.data(), (int) samples.size()); } catch (...) {}
    if (result != 0 || stop_requested || env->ExceptionCheck()) return nullptr;
    return bytes_of(env, listener.text);
}

extern "C" JNIEXPORT void JNICALL
Java_com_wak_app_SpeechNative_stopConvert(JNIEnv *, jobject) { stop_convert = true; }

extern "C" JNIEXPORT jboolean JNICALL
Java_com_wak_app_SpeechNative_convert(JNIEnv *env, jobject, jstring from, jstring to, jobject target) {
    Listener listener{env, target, env->GetMethodID(env->GetObjectClass(target), "onSpeech", "(I[B)V"), {}};
    if (!listener.progress) return JNI_FALSE;
    const char *a = env->GetStringUTFChars(from, nullptr), *b = env->GetStringUTFChars(to, nullptr);
    stop_convert = false;
    bool done = false;
    try {
        done = convert_model(a, b, [&](int percent) {
            if (percent != listener.last) { listener.last = percent; report(&listener, percent); }
            return !stop_convert && !env->ExceptionCheck();
        });
    } catch (...) {}
    env->ReleaseStringUTFChars(from, a);
    env->ReleaseStringUTFChars(to, b);
    return done ? JNI_TRUE : JNI_FALSE;
}
