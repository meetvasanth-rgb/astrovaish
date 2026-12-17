package com.astrovaish.app;

import android.annotation.SuppressLint;
import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

public final class MainActivity extends Activity {
    private static final Uri SITE = Uri.parse("https://astrovaish.com");
    private static final String SESSION_COOKIE = "astrovaish_session=";
    private static final int CHAT_MIC_PERMISSION = 41;
    private final Screen reports = new Screen("/reports", R.string.nav_reports, R.id.nav_reports);
    private final Screen predictions = new Screen("/predictions", R.string.nav_predictions, R.id.nav_predictions);
    private final Screen chat = new Screen("/chat", R.string.nav_chat, R.id.nav_chat);
    private final Screen profile = new Screen("/profile", R.string.nav_profile, R.id.nav_profile);
    private final Screen settingsScreen = new Screen("/settings", R.string.settings, View.NO_ID);
    private final Screen privacy = new Screen("/privacy", R.string.privacy_policy, View.NO_ID);
    private final Screen onboarding = new Screen("/onboarding", R.string.app_name, View.NO_ID);
    private boolean needsOnboarding = true;
    private boolean inForeground;
    private Screen active;
    private WebMessagePort pendingChatMicPort;
    private String pendingChatMicId;
    private boolean pendingChatSpeechDetection;
    private ChatRecorder chatRecorder;
    private View home;
    private View reader;
    private View readerToolbar;
    private View progress;
    private View retry;
    private FrameLayout pages;
    private TextView title;
    private PdfSaver pdf;
    private String downloadScript;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.activity);
        home = findViewById(R.id.home);
        reader = findViewById(R.id.reader);
        readerToolbar = findViewById(R.id.reader_toolbar);
        pages = findViewById(R.id.pages);
        progress = findViewById(R.id.page_progress);
        retry = findViewById(R.id.page_retry);
        title = findViewById(R.id.page_title);
        pdf = new PdfSaver(this);
        chatRecorder = new ChatRecorder(this);

        try (InputStream stream = getAssets().open("pdf-download.js");
             ByteArrayOutputStream script = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int count;
            while ((count = stream.read(buffer)) != -1) script.write(buffer, 0, count);
            downloadScript = new String(script.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException error) {
            throw new IllegalStateException("Missing report download support.", error);
        }

        View root = findViewById(R.id.app_root);
        View navigation = findViewById(R.id.app_navigation);
        navigation.setVisibility(View.GONE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                navigation.setVisibility(needsOnboarding || insets.isVisible(WindowInsets.Type.ime()) ? View.GONE : View.VISIBLE);
                return insets;
            });
        }

        wireHomeGalleries();
        findViewById(R.id.open_reports).setOnClickListener(view -> show(reports));
        findViewById(R.id.home_settings).setOnClickListener(view -> show(settingsScreen));
        findViewById(R.id.nav_home).setOnClickListener(view -> showHome());
        findViewById(R.id.nav_reports).setOnClickListener(view -> show(reports));
        findViewById(R.id.nav_predictions).setOnClickListener(view -> show(predictions));
        findViewById(R.id.open_predictions).setOnClickListener(view -> show(predictions, "day=today"));
        findViewById(R.id.nav_chat).setOnClickListener(view -> show(chat));
        findViewById(R.id.nav_profile).setOnClickListener(view -> show(profile));
        findViewById(R.id.back_home).setOnClickListener(view -> showHome());
        findViewById(R.id.retry_page).setOnClickListener(view -> {
            if (active != null) active.web.reload();
        });
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        show(onboarding);
    }

    private void wireHomeGalleries() {
        HomeGallery hero = findViewById(R.id.home_hero_gallery);
        hero.setCardAction(R.id.open_full_horoscope, () -> show(reports, "report=vedic-life"));
        hero.setCardAction(R.id.open_hero_meera, () -> show(chat, "astrologer=meera"));
        hero.setCardAction(R.id.open_hero_annual, () -> show(reports, "report=horoscope-2027"));
        wireGalleryPlayback(hero, R.id.home_banner_playback);

        HomeGallery astrologers = findViewById(R.id.home_astrologer_gallery);
        astrologers.setCardAction(R.id.home_chat_meera, () -> show(chat, "astrologer=meera"));
        astrologers.setCardAction(R.id.home_chat_arjun, () -> show(chat, "astrologer=arjun"));
        astrologers.setCardAction(R.id.home_chat_lakshmi, () -> show(chat, "astrologer=lakshmi"));
        astrologers.setCardAction(R.id.home_chat_ananya, () -> show(chat, "astrologer=ananya"));
        astrologers.setCardAction(R.id.home_chat_rishi, () -> show(chat, "astrologer=rishi"));
        wireGalleryPlayback(astrologers, R.id.home_astrologer_playback);
        home.setOnScrollChangeListener((view, x, y, oldX, oldY) -> {
            hero.refreshRotation();
            astrologers.refreshRotation();
        });

        HomeGallery stack = findViewById(R.id.home_report_stack);
        stack.setCardAction(R.id.open_wealth, () -> show(reports, "report=wealth"));
        stack.setCardAction(R.id.open_marriage, () -> show(reports, "report=marriage"));
        stack.setCardAction(R.id.open_matching, () -> show(reports, "report=matching"));
        stack.setCardAction(R.id.open_annual, () -> show(reports, "report=horoscope-2027"));

        View previous = findViewById(R.id.home_previous_report);
        View next = findViewById(R.id.home_next_report);
        TextView position = findViewById(R.id.home_report_position);
        previous.setOnClickListener(view -> stack.moveBy(-1));
        next.setOnClickListener(view -> stack.moveBy(1));
        stack.setPageListener((index, count) -> {
            position.setText(getString(R.string.home_report_position, index + 1, count));
            previous.setEnabled(index > 0);
            next.setEnabled(index < count - 1);
            previous.setAlpha(previous.isEnabled() ? 1f : 0.42f);
            next.setAlpha(next.isEnabled() ? 1f : 0.42f);
        });
    }

    private void wireGalleryPlayback(HomeGallery gallery, int playbackId) {
        ImageButton playback = findViewById(playbackId);
        playback.setVisibility(gallery.supportsAutomaticRotation() ? View.VISIBLE : View.GONE);
        playback.setOnClickListener(view -> {
            boolean enabled = !gallery.isRotationEnabled();
            gallery.setRotationEnabled(enabled);
            playback.setImageResource(enabled ? R.drawable.ic_home_pause : R.drawable.ic_home_play);
            playback.setContentDescription(getString(enabled ? R.string.home_pause_rotation : R.string.home_start_rotation));
        });
    }

    private void show(Screen screen) {
        show(screen, null);
    }

    private void show(Screen screen, String query) {
        home.setVisibility(View.GONE);
        reader.setVisibility(View.VISIBLE);
        readerToolbar.setVisibility(screen == privacy ? View.VISIBLE : View.GONE);
        if (active != null && active != screen) hideActiveScreen();
        active = screen;
        title.setText(screen.title);
        selectDestination(screen.destination);
        String url = SITE.toString() + screen.path + (query == null ? "" : "?" + query);
        if (screen.web == null) {
            screen.web = createWebView(screen);
            pages.addView(screen.web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
            screen.web.loadUrl(url);
        } else if (query != null || screen == profile || (screen.web.getUrl() != null &&
            !screen.path.equals(Uri.parse(screen.web.getUrl()).getPath()))) {
            screen.web.loadUrl(url);
        }
        screen.web.setVisibility(View.VISIBLE);
        if (screen == predictions && query == null && !screen.loading) {
            screen.web.evaluateJavascript("window.dispatchEvent(new Event('astrovaish-predictions-foreground'))", null);
        } else if (screen == chat && query == null && !screen.loading) {
            screen.web.evaluateJavascript("window.dispatchEvent(new Event('astrovaish-chat-foreground'))", null);
        }
        showStatus(screen);
    }

    private void hideActiveScreen() {
        if (active == chat) {
            stopChatRecording();
        }
        if (active == predictions) {
            active.web.evaluateJavascript("window.dispatchEvent(new Event('astrovaish-predictions-background'))", null);
        }
        active.web.setVisibility(View.GONE);
    }

    private void showHome() {
        if (needsOnboarding) {
            show(onboarding);
            return;
        }
        if (active != null) hideActiveScreen();
        reader.setVisibility(View.GONE);
        home.setVisibility(View.VISIBLE);
        active = null;
        selectDestination(R.id.nav_home);
    }

    private void selectDestination(int selectedId) {
        for (int id : new int[] {R.id.nav_home, R.id.nav_reports, R.id.nav_chat, R.id.nav_predictions, R.id.nav_profile}) {
            View destination = findViewById(id);
            destination.setSelected(id == selectedId);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                destination.setStateDescription(id == selectedId ? getString(R.string.nav_selected) : null);
            }
        }
    }

    private static String sessionCookie(String cookies) {
        if (cookies == null) return null;
        for (String entry : cookies.split(";")) {
            String cookie = entry.trim();
            if (cookie.startsWith(SESSION_COOKIE) && cookie.length() > SESSION_COOKIE.length()) return cookie;
        }
        return null;
    }

    private void finishSignOut(int notice) {
        needsOnboarding = true;
        findViewById(R.id.app_navigation).setVisibility(View.GONE);
        show(onboarding);
        destroyScreen(reports);
        destroyScreen(chat);
        destroyScreen(predictions);
        destroyScreen(privacy);
        destroyScreen(profile);
        destroyScreen(settingsScreen);
        pdf.onDestination(null);
        Toast.makeText(this, notice, Toast.LENGTH_SHORT).show();
    }

    private void back() {
        if (active == onboarding && onboarding.web != null
                && "/privacy".equals(Uri.parse(onboarding.web.getUrl() == null ? "" : onboarding.web.getUrl()).getPath())) {
            onboarding.web.goBack();
            return;
        }
        if (active == null || active == onboarding) finish();
        else showHome();
    }

    @Override
    // Android 13+ uses the dispatcher registered in onCreate.
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    private WebView createWebView(Screen screen) {
        WebView web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " AstrovaishAndroid/5");
        if (screen == chat) settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (screen == chat && active == chat && chat.web == web && web.getUrl() != null
                        && isSite(request.getOrigin()) && isSite(Uri.parse(web.getUrl()))
                        && chat.path.equals(Uri.parse(web.getUrl()).getPath())
                        && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                        && request.getResources().length == 1
                        && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(request.getResources()[0])) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    request.deny();
                }
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!isSite(request.getUrl())) return true;
                if (!request.isForMainFrame()) return false;
                String path = request.getUrl().getPath();
                if (needsOnboarding) {
                    if (screen == onboarding && "/".equals(path)
                            && "complete".equals(request.getUrl().getQueryParameter("onboarding"))
                            && sessionCookie(CookieManager.getInstance().getCookie(SITE.toString())) != null) {
                        needsOnboarding = false;
                        findViewById(R.id.app_navigation).setVisibility(View.VISIBLE);
                        findViewById(R.id.app_root).requestApplyInsets();
                        showHome();
                        destroyScreen(onboarding);
                        return true;
                    }
                    return !"/onboarding".equals(path) && !"/privacy".equals(path);
                }
                if ("/".equals(path) && request.getUrl().getQuery() == null) {
                    showHome();
                    return true;
                }
                Screen target = "/reports".equals(path) ? reports : "/chat".equals(path) ? chat
                    : "/predictions".equals(path) ? predictions : "/profile".equals(path) ? profile
                    : "/settings".equals(path) ? settingsScreen
                    : "/privacy".equals(path) ? privacy : null;
                String query = request.getUrl().getEncodedQuery();
                if (target == null || target == screen || (query != null && target != profile && target != reports)) return false;
                if (view.getUrl() != null && "/delete-account".equals(Uri.parse(view.getUrl()).getPath())) return false;
                show(target, query);
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                if (screen.web != view) return;
                disconnectReports(screen);
                Uri page = Uri.parse(url);
                if (isSite(page) && ("1".equals(page.getQueryParameter("signed-out")) ||
                    ("/delete-account".equals(page.getPath()) && "1".equals(page.getQueryParameter("deleted"))))) {
                    if (active == screen && screen != onboarding) {
                        finishSignOut(R.string.signed_out);
                        return;
                    }
                    if (active != null && active != screen) showHome();
                    if (screen != reports) destroyScreen(reports);
                    if (screen != chat) destroyScreen(chat);
                    if (screen != predictions) destroyScreen(predictions);
                    if (screen != privacy) destroyScreen(privacy);
                    if (screen != profile) destroyScreen(profile);
                    if (screen != settingsScreen) destroyScreen(settingsScreen);
                    pdf.onDestination(null);
                }
                screen.loading = true;
                screen.failed = false;
                showStatus(screen);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (screen.web != view || !isSite(Uri.parse(url))) return;
                screen.loading = false;
                showStatus(screen);
                if (screen.failed) return;
                if (screen == reports || screen == chat) connectReports(screen);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (screen.web == view && request.isForMainFrame()) showFailure(screen);
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (screen.web == view && request.isForMainFrame()) showFailure(screen);
            }
        });
        return web;
    }

    private boolean isChatVoicePort(WebMessagePort port) {
        if (active != chat || port != chat.reportPort || chat.web == null || chat.web.getUrl() == null) return false;
        Uri page = Uri.parse(chat.web.getUrl());
        return isSite(page) && chat.path.equals(page.getPath());
    }

    private void stopChatRecording() {
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        pendingChatMicPort = null;
        pendingChatMicId = null;
        chatRecorder.cancel();
        if (chat.web != null) {
            chat.web.evaluateJavascript("window.dispatchEvent(new Event('astrovaish-chat-background'))", null);
        }
    }

    private void handleChatRecording(WebMessagePort port, JSONObject command) {
        if (!isChatVoicePort(port)) return;
        String type = command.optString("type");
        if ("voice-call-start".equals(type)) {
            if (inForeground) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            return;
        }
        if ("voice-call-end".equals(type)) {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            return;
        }
        String id = command.optString("id");
        if (!id.matches("[a-f0-9-]{36}")) return;
        switch (type) {
            case "voice-start":
            case "voice-listen":
                boolean detectSpeech = "voice-listen".equals(command.optString("type"));
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    startChatRecording(port, id, detectSpeech);
                } else if (pendingChatMicPort == null) {
                    pendingChatMicPort = port;
                    pendingChatMicId = id;
                    pendingChatSpeechDetection = detectSpeech;
                    requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, CHAT_MIC_PERMISSION);
                }
                break;
            case "voice-finish":
                if (chatRecorder.matches(id)) chatRecorder.finish();
                break;
            case "voice-cancel":
                if (id.equals(pendingChatMicId)) {
                    pendingChatMicPort = null;
                    pendingChatMicId = null;
                }
                if (chatRecorder.matches(id)) chatRecorder.cancel();
                break;
        }
    }

    private void startChatRecording(WebMessagePort port, String id, boolean detectSpeech) {
        chatRecorder.start(id, detectSpeech, (type, value) -> sendChatRecording(port, id, type, value));
    }

    private void sendChatRecording(WebMessagePort port, String id, String type, String value) {
        if (!isChatVoicePort(port)) return;
        port.postMessage(new WebMessage("{\"id\":" + JSONObject.quote(id) + ",\"type\":"
            + JSONObject.quote(type) + ",\"value\":" + JSONObject.quote(value) + "}"));
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != CHAT_MIC_PERMISSION || pendingChatMicPort == null) return;
        WebMessagePort port = pendingChatMicPort;
        String id = pendingChatMicId;
        boolean detectSpeech = pendingChatSpeechDetection;
        pendingChatMicPort = null;
        pendingChatMicId = null;
        if (!isChatVoicePort(port)) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            startChatRecording(port, id, detectSpeech);
        } else {
            sendChatRecording(port, id, "error", "permission");
        }
    }

    private static boolean isSite(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
            && SITE.getHost().equals(uri.getHost()) && uri.getUserInfo() == null
            && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private void showFailure(Screen screen) {
        if (screen == chat) stopChatRecording();
        screen.failed = true;
        screen.loading = false;
        showStatus(screen);
    }

    private void showStatus(Screen screen) {
        if (active != screen) return;
        retry.setVisibility(screen.failed ? View.VISIBLE : View.GONE);
        progress.setVisibility(screen.loading ? View.VISIBLE : View.GONE);
    }

    private void connectReports(Screen screen) {
        disconnectReports(screen);
        String session = UUID.randomUUID().toString();
        WebMessagePort[] channel = screen.web.createWebMessageChannel();
        screen.reportPort = channel[0];
        channel[0].setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override
            public void onMessage(WebMessagePort port, WebMessage message) {
                if (screen.reportPort == port && screen.web.getUrl() != null
                    && isSite(Uri.parse(screen.web.getUrl()))) {
                    String data = message.getData();
                    if (screen == chat && data != null && data.length() < 200) {
                        try {
                            JSONObject command = new JSONObject(data);
                            if (command.optString("type").startsWith("voice-")) {
                                handleChatRecording(port, command);
                                return;
                            }
                        } catch (org.json.JSONException ignored) {
                            // Preserve the PDF handler for non-voice messages.
                        }
                    }
                    pdf.accept(data);
                }
            }
        });
        screen.web.evaluateJavascript(downloadScript + "(" + JSONObject.quote(session) + ")", result -> {
            if (screen.reportPort == channel[0] && screen.web.getUrl() != null
                && isSite(Uri.parse(screen.web.getUrl()))) {
                screen.web.postWebMessage(new WebMessage(session, new WebMessagePort[] {channel[1]}), SITE);
            } else {
                channel[1].close();
            }
        });
    }

    private void disconnectReports(Screen screen) {
        if (screen.reportPort == null) return;
        if (screen == chat) stopChatRecording();
        screen.reportPort.close();
        screen.reportPort = null;
        pdf.clearTransfer();
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PdfSaver.REQUEST_CODE) {
            pdf.onDestination(result == RESULT_OK && data != null ? data.getData() : null);
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        inForeground = true;
    }

    @Override
    protected void onStop() {
        inForeground = false;
        stopChatRecording();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        destroyScreen(reports);
        destroyScreen(chat);
        destroyScreen(predictions);
        destroyScreen(privacy);
        destroyScreen(profile);
        destroyScreen(settingsScreen);
        destroyScreen(onboarding);
        super.onDestroy();
    }

    private void destroyScreen(Screen screen) {
        if (screen.web == null) return;
        disconnectReports(screen);
        pages.removeView(screen.web);
        screen.web.destroy();
        screen.web = null;
        screen.loading = true;
        screen.failed = false;
    }

    private static final class Screen {
        final String path;
        final int title;
        WebView web;
        WebMessagePort reportPort;
        final int destination;
        boolean loading = true;
        boolean failed;

        Screen(String path, int title, int destination) {
            this.path = path;
            this.title = title;
            this.destination = destination;
        }
    }
}
