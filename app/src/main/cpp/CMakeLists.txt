cmake_minimum_required(VERSION 3.22.1)
project(wakspeech C CXX)

# Speech recognition on the phone: whisper.cpp (MIT), pinned to one commit.
include(FetchContent)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_LIBRARY_OUTPUT_DIRECTORY})
set(BUILD_SHARED_LIBS ON CACHE BOOL "" FORCE)
set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)
set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
set(GGML_LLAMAFILE OFF CACHE BOOL "" FORCE)
# One library per processor generation; the phone loads the fastest one it supports.
set(GGML_BACKEND_DL ON CACHE BOOL "" FORCE)
set(GGML_CPU_ALL_VARIANTS ON CACHE BOOL "" FORCE)
# Newer phones use 16 KB memory pages.
add_link_options(-Wl,-z,max-page-size=16384 -Wl,-z,common-page-size=16384)

FetchContent_Declare(whisper GIT_REPOSITORY https://github.com/ggml-org/whisper.cpp.git GIT_TAG 96ec4d9823e9d0211944172da35f9f29134af990)
FetchContent_MakeAvailable(whisper)

add_library(wakspeech SHARED speech.cpp)
target_link_libraries(wakspeech whisper ggml log)
