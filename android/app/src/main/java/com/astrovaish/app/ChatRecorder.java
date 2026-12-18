package com.astrovaish.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.function.BiConsumer;

final class ChatRecorder {
    // Allow for encoder padding below the transcription service's 30-second limit.
    private static final long MAX_RECORDING_MS = 28_000;
    private static final long INITIAL_SILENCE_MS = 12_000;
    private static final long END_OF_SPEECH_MS = 5_000;
    private static final int SAMPLE_MS = 100;
    private static final long MAX_AUDIO_BYTES = 384_000;
    private final Context context;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = this::finish;
    private final Runnable meter = this::checkForSpeech;
    private MediaRecorder recorder;
    private File recording;
    private long startedAt;
    private long lastSpeechAt;
    private long steadySince;
    private double noiseFloor;
    private double speechLevel;
    private int previousPeak;
    private int consecutiveSpeechSamples;
    private BiConsumer<String, String> reply;
    private String recordingId;

    ChatRecorder(Context context) {
        this.context = context;
    }

    @SuppressLint("MissingPermission") // MainActivity checks RECORD_AUDIO before opening the recorder.
    @SuppressWarnings("deprecation")
    void start(String id, boolean detectSpeech, BiConsumer<String, String> respond) {
        cancel();
        recordingId = id;
        reply = respond;
        try {
            recording = File.createTempFile("meera-", ".m4a", context.getCacheDir());
            recorder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                ? new MediaRecorder(context) : new MediaRecorder();
            recorder.setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION);
            recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            recorder.setAudioChannels(1);
            recorder.setAudioEncodingBitRate(64_000);
            recorder.setOutputFile(recording.getAbsolutePath());
            recorder.setOnErrorListener((source, what, extra) -> {
                if (source == recorder) fail("unavailable");
            });
            recorder.prepare();
            recorder.start();
            startedAt = SystemClock.elapsedRealtime();
            steadySince = startedAt;
            if (detectSpeech) handler.postDelayed(meter, SAMPLE_MS);
            handler.postDelayed(timeout, MAX_RECORDING_MS);
            respond.accept("started", "");
        } catch (IOException | RuntimeException error) {
            fail("unavailable");
        }
    }

    private void checkForSpeech() {
        if (recorder == null) return;
        long now = SystemClock.elapsedRealtime();
        int peak;
        try {
            peak = recorder.getMaxAmplitude();
        } catch (RuntimeException error) {
            fail("unavailable");
            return;
        }
        if (Math.abs(peak - previousPeak) > Math.max(100, previousPeak * .16)) steadySince = now;
        previousPeak = peak;
        boolean steady = now - steadySince >= 650;
        double threshold = lastSpeechAt == 0
            ? Math.max(500, noiseFloor * 2.8) : Math.max(320, Math.max(noiseFloor * 2, speechLevel * .26));
        if (peak >= threshold && !steady) {
            if (++consecutiveSpeechSamples >= 2) {
                lastSpeechAt = now;
                speechLevel = speechLevel == 0 ? peak : speechLevel * .94 + peak * .06;
            }
        } else {
            consecutiveSpeechSamples = 0;
            noiseFloor += (Math.max(50, peak) - noiseFloor) * (steady ? .24 : .12);
        }
        if (lastSpeechAt != 0 && now - lastSpeechAt >= END_OF_SPEECH_MS) {
            finish();
        } else if (lastSpeechAt == 0 && now - startedAt >= INITIAL_SILENCE_MS) {
            fail("silence");
        } else {
            handler.postDelayed(meter, SAMPLE_MS);
        }
    }

    void finish() {
        if (recorder == null) return;
        BiConsumer<String, String> respond = reply;
        try {
            if (SystemClock.elapsedRealtime() - startedAt < 400) {
                respond.accept("error", "short");
                return;
            }
            recorder.stop();
            long size = recording.length();
            if (size == 0 || size > MAX_AUDIO_BYTES) {
                respond.accept("error", "unavailable");
                return;
            }
            String data = Base64.encodeToString(Files.readAllBytes(recording.toPath()), Base64.NO_WRAP);
            respond.accept("recorded", data);
        } catch (IOException | RuntimeException error) {
            respond.accept("error", "unavailable");
        } finally {
            cancel();
        }
    }

    private void fail(String code) {
        BiConsumer<String, String> respond = reply;
        cancel();
        respond.accept("error", code);
    }

    boolean matches(String id) {
        return id.equals(recordingId);
    }

    void cancel() {
        handler.removeCallbacks(timeout);
        handler.removeCallbacks(meter);
        if (recorder != null) recorder.release();
        if (recording != null) recording.delete();
        recorder = null;
        recording = null;
        reply = null;
        recordingId = null;
        lastSpeechAt = 0;
        consecutiveSpeechSamples = 0;
        noiseFloor = 120;
        speechLevel = 0;
        previousPeak = 0;
    }
}
