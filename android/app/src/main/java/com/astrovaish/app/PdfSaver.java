package com.astrovaish.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;

final class PdfSaver {
    static final int REQUEST_CODE = 41;
    private static final int MAX_BYTES = 16 * 1024 * 1024;
    private final Activity activity;
    private File receiving;
    private OutputStream stream;
    private String filename;
    private int expectedBytes;
    private int receivedBytes;
    private File awaitingDestination;

    PdfSaver(Activity activity) {
        this.activity = activity;
    }

    void accept(String data) {
        if (data == null || data.length() > 33_000) return;
        try {
            JSONObject packet = new JSONObject(data);
            switch (packet.getString("type")) {
                case "start" -> start(packet);
                case "chunk" -> append(packet.getString("data"));
                case "finish" -> finish();
                case "error" -> fail();
                default -> { }
            }
        } catch (JSONException | IOException | IllegalArgumentException | ActivityNotFoundException error) {
            fail();
        }
    }

    private void start(JSONObject packet) throws IOException, JSONException {
        clearTransfer();
        if (awaitingDestination != null) return;

        String name = packet.getString("filename").replaceAll("[^A-Za-z0-9 ._-]", "_");
        filename = name.matches("(?i)[A-Za-z0-9][A-Za-z0-9 ._-]{0,90}\\.pdf") ? name : "Astrovaish-report.pdf";
        expectedBytes = packet.getInt("size");
        if (expectedBytes < 5 || expectedBytes > MAX_BYTES) throw new IOException("Unexpected PDF size.");

        receiving = File.createTempFile("astrovaish-", ".pdf", activity.getCacheDir());
        stream = new FileOutputStream(receiving);
    }

    private void append(String data) throws IOException {
        if (stream == null) return;
        byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
        if (receivedBytes == 0 && (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P'
            || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-')) {
            throw new IOException("Download is not a PDF.");
        }
        if (bytes.length > expectedBytes - receivedBytes) throw new IOException("PDF exceeds expected size.");
        stream.write(bytes);
        receivedBytes += bytes.length;
    }

    private void finish() throws IOException {
        if (stream == null) return;
        if (receivedBytes != expectedBytes) throw new IOException("Incomplete PDF.");
        stream.close();
        stream = null;
        awaitingDestination = receiving;
        receiving = null;
        try {
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/pdf")
                .putExtra(Intent.EXTRA_TITLE, filename);
            activity.startActivityForResult(intent, REQUEST_CODE);
        } catch (ActivityNotFoundException failure) {
            awaitingDestination.delete();
            awaitingDestination = null;
            throw failure;
        }
    }

    void onDestination(Uri destination) {
        File report = awaitingDestination;
        awaitingDestination = null;
        if (report == null) return;
        if (destination == null) {
            report.delete();
            return;
        }
        new Thread(() -> {
            int message = R.string.pdf_saved;
            try (OutputStream output = activity.getContentResolver().openOutputStream(destination)) {
                if (output == null) throw new IOException("Could not open destination.");
                Files.copy(report.toPath(), output);
            } catch (IOException | SecurityException error) {
                message = R.string.pdf_failed;
            } finally {
                report.delete();
            }
            int result = message;
            activity.runOnUiThread(() -> notifyUser(result));
        }, "Astrovaish PDF export").start();
    }

    void clearTransfer() {
        if (stream != null) {
            try { stream.close(); } catch (IOException ignored) { }
            stream = null;
        }
        if (receiving != null) {
            receiving.delete();
            receiving = null;
        }
        receivedBytes = 0;
    }

    private void fail() {
        clearTransfer();
        notifyUser(R.string.pdf_failed);
    }

    private void notifyUser(int message) {
        Toast.makeText(activity, message, Toast.LENGTH_LONG).show();
    }
}
