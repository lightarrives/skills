# 来源

- 上游：https://github.com/viprasol-tech/claude-video-editing-skills ，提交 `1e0e2129d3d9f0801c0349e3543d459de41e9da9`。
- `video-studio/` 为上游 `plugins/video-studio/`的适配副本，许可见 `LICENSE`（MIT）。

## ReadyAgent 国内分发适配

调整 check_env.py 和 render.py 以便按需使用本机 Chrome、Edge。新增 runtime/prepare.py 和按内容摘要校验的模型清单。

- [SYSTRAN faster-whisper-small](https://huggingface.co/Systran/faster-whisper-small/tree/536b0662742c02347bc0e980a01041f333bce120) 使用 MIT，国内镜像保留原始权重、README 与 OpenAI 许可。
- Google MediaPipe 的 [BlazeFace 短距模型](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) 和 [多类人像分割模型](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite) 保持原始字节，按 Apache-2.0 附许可，见 runtime/mediapipe/LICENSE。
