package com.astrovaish.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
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
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.DateFormat;
import java.util.Date;
import java.util.UUID;
import javax.net.ssl.HttpsURLConnection;

public final class MainActivity extends Activity {
    private static final Uri SITE = Uri.parse("https://astrovaish.com");
    private static final String SESSION_COOKIE = "astrovaish_session=";
    private static final String KUNDLI = "kundli-panel";
    private static final String RAHU = "rahu-panel";
    private static final String WEALTH = "wealth-panel";
    private static final String FORECASTS = "forecast-panel";
    private static final String CHAT = "ai-panel";
    private final Screen portal = new Screen("/", R.string.app_name);
    private final Screen tarot = new Screen("/tarot", R.string.open_tarot);
    private final Screen privacy = new Screen("/privacy", R.string.privacy_policy);
    private Screen active;
    private View home;
    private View reader;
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
        pages = findViewById(R.id.pages);
        progress = findViewById(R.id.page_progress);
        retry = findViewById(R.id.page_retry);
        title = findViewById(R.id.page_title);
        pdf = new PdfSaver(this);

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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            View navigation = findViewById(R.id.app_navigation);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                navigation.setVisibility(insets.isVisible(WindowInsets.Type.ime()) ? View.GONE : View.VISIBLE);
                return insets;
            });
        }

        findViewById(R.id.open_today).setOnClickListener(view -> show(portal, FORECASTS));
        findViewById(R.id.open_kundli).setOnClickListener(view -> show(portal, KUNDLI));
        findViewById(R.id.open_rahu).setOnClickListener(view -> show(portal, RAHU));
        findViewById(R.id.open_wealth).setOnClickListener(view -> show(portal, WEALTH));
        findViewById(R.id.open_astrologers).setOnClickListener(view -> show(portal, CHAT));
        findViewById(R.id.open_tarot).setOnClickListener(view -> show(tarot, null));
        findViewById(R.id.open_privacy).setOnClickListener(view -> show(privacy, null));
        findViewById(R.id.nav_home).setOnClickListener(view -> showHome());
        findViewById(R.id.nav_reports).setOnClickListener(view -> show(portal, KUNDLI));
        findViewById(R.id.nav_chat).setOnClickListener(view -> show(portal, CHAT));
        findViewById(R.id.nav_forecasts).setOnClickListener(view -> show(portal, FORECASTS));
        findViewById(R.id.nav_tarot).setOnClickListener(view -> show(tarot, null));
        findViewById(R.id.back_home).setOnClickListener(view -> showHome());
        findViewById(R.id.home_sign_out).setOnClickListener(view -> signOut());
        findViewById(R.id.reader_sign_out).setOnClickListener(view -> signOut());
        findViewById(R.id.retry_page).setOnClickListener(view -> {
            if (active != null) active.web.loadUrl(SITE.toString() + active.path);
        });
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        selectDestination(R.id.nav_home);
    }

    @Override
    protected void onResume() {
        super.onResume();
        TextView date = findViewById(R.id.home_date);
        date.setText(DateFormat.getDateInstance(DateFormat.FULL).format(new Date()));
    }

    private void show(Screen screen, String panel) {
        home.setVisibility(View.GONE);
        reader.setVisibility(View.VISIBLE);
        if (active != null && active != screen) active.web.setVisibility(View.GONE);
        active = screen;
        title.setText(panel == null ? screen.title : switch (panel) {
            case RAHU -> R.string.open_rahu;
            case WEALTH -> R.string.open_wealth;
            case FORECASTS -> R.string.open_forecasts;
            case CHAT -> R.string.open_astrologers;
            default -> R.string.open_kundli;
        });
        int destination = panel == null ? (screen == tarot ? R.id.nav_tarot : View.NO_ID) : switch (panel) {
            case CHAT -> R.id.nav_chat;
            case FORECASTS -> R.id.nav_forecasts;
            default -> R.id.nav_reports;
        };
        selectDestination(destination);
        screen.panel = panel;
        if (screen.web == null) {
            screen.web = createWebView(screen);
            pages.addView(screen.web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
            screen.web.loadUrl(SITE.toString() + screen.path);
        } else if (screen.web.getUrl() != null &&
            !screen.path.equals(Uri.parse(screen.web.getUrl()).getPath())) {
            screen.web.loadUrl(SITE.toString() + screen.path);
        } else if (!screen.loading && !screen.failed) {
            selectPanel(screen);
        }
        screen.web.setVisibility(View.VISIBLE);
        showStatus(screen);
    }

    private void showHome() {
        if (active != null) active.web.setVisibility(View.GONE);
        reader.setVisibility(View.GONE);
        home.setVisibility(View.VISIBLE);
        active = null;
        selectDestination(R.id.nav_home);
    }

    private void selectDestination(int selectedId) {
        for (int id : new int[] {R.id.nav_home, R.id.nav_reports, R.id.nav_chat, R.id.nav_forecasts, R.id.nav_tarot}) {
            View destination = findViewById(id);
            destination.setSelected(id == selectedId);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                destination.setStateDescription(id == selectedId ? getString(R.string.nav_selected) : null);
            }
        }
    }

    private void signOut() {
        CookieManager cookies = CookieManager.getInstance();
        String session = sessionCookie(cookies.getCookie(SITE.toString()));
        if (session == null) {
            finishSignOut(R.string.already_signed_out);
            return;
        }
        AlertDialog progressDialog = new AlertDialog.Builder(this)
            .setMessage(R.string.signing_out).setCancelable(false).show();
        new Thread(() -> {
            String expiredCookie = null;
            try {
                expiredCookie = endSession(session);
            } catch (IOException ignored) {
                // Keep the app signed in when the server cannot confirm logout.
            }
            String result = expiredCookie;
            runOnUiThread(() -> {
                if (isDestroyed() || isFinishing()) return;
                if (result == null) {
                    progressDialog.dismiss();
                    Toast.makeText(this, R.string.sign_out_failed, Toast.LENGTH_LONG).show();
                    return;
                }
                cookies.setCookie(SITE.toString(), result, applied -> {
                    if (isDestroyed() || isFinishing()) return;
                    progressDialog.dismiss();
                    if (Boolean.TRUE.equals(applied) || sessionCookie(cookies.getCookie(SITE.toString())) == null) {
                        finishSignOut(R.string.signed_out);
                    } else {
                        Toast.makeText(this, R.string.sign_out_failed, Toast.LENGTH_LONG).show();
                    }
                });
            });
        }, "Astrovaish sign out").start();
    }

    private static String sessionCookie(String cookies) {
        if (cookies == null) return null;
        for (String entry : cookies.split(";")) {
            String cookie = entry.trim();
            if (cookie.startsWith(SESSION_COOKIE) && cookie.length() > SESSION_COOKIE.length()) return cookie;
        }
        return null;
    }

    private static String endSession(String session) throws IOException {
        URL endpoint = new URL(SITE + "/api/auth/logout");
        HttpsURLConnection request = (HttpsURLConnection) endpoint.openConnection();
        try {
            request.setConnectTimeout(12_000);
            request.setReadTimeout(12_000);
            request.setInstanceFollowRedirects(false);
            request.setRequestMethod("POST");
            request.setRequestProperty("Cookie", session);
            if (request.getResponseCode() != 200) return null;
            String cookie = request.getHeaderField("Set-Cookie");
            return cookie != null && cookie.startsWith(SESSION_COOKIE + ";") ? cookie : null;
        } finally {
            request.disconnect();
        }
    }

    private void finishSignOut(int notice) {
        showHome();
        destroyScreen(portal);
        destroyScreen(tarot);
        destroyScreen(privacy);
        pdf.onDestination(null);
        Toast.makeText(this, notice, Toast.LENGTH_SHORT).show();
    }

    private void back() {
        if (active == null) finish();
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
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isSite(request.getUrl());
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                if (screen.web != view) return;
                disconnectReports(screen);
                Uri page = Uri.parse(url);
                if (isSite(page) && ("1".equals(page.getQueryParameter("signed-out")) ||
                    ("/delete-account".equals(page.getPath()) && "1".equals(page.getQueryParameter("deleted"))))) {
                    if (active != null && active != screen) showHome();
                    if (screen != portal) destroyScreen(portal);
                    if (screen != tarot) destroyScreen(tarot);
                    if (screen != privacy) destroyScreen(privacy);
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
                if (screen == portal) connectReports(screen);
                selectPanel(screen);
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

    private static boolean isSite(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
            && SITE.getHost().equals(uri.getHost()) && uri.getUserInfo() == null
            && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private void showFailure(Screen screen) {
        screen.failed = true;
        screen.loading = false;
        showStatus(screen);
    }

    private void showStatus(Screen screen) {
        if (active != screen) return;
        retry.setVisibility(screen.failed ? View.VISIBLE : View.GONE);
        progress.setVisibility(screen.loading ? View.VISIBLE : View.GONE);
    }

    private void selectPanel(Screen screen) {
        if (screen.panel == null || screen.web.getUrl() == null ||
            !isSite(Uri.parse(screen.web.getUrl()))) return;
        String selector = JSONObject.quote("button.service-tab[data-panel='" + screen.panel + "']");
        String scrollTarget = JSONObject.quote(FORECASTS.equals(screen.panel) ? "#forecast-panel" : "#app-workspace");
        screen.web.evaluateJavascript("(() => { const tab = document.querySelector(" + selector
            + "); if (!tab) return false; tab.click();"
            + " document.querySelector(" + scrollTarget + ")?.scrollIntoView(); return true; })()", null);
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
                    pdf.accept(message.getData());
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
    protected void onDestroy() {
        destroyScreen(portal);
        destroyScreen(tarot);
        destroyScreen(privacy);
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
        String panel;
        boolean loading = true;
        boolean failed;

        Screen(String path, int title) {
            this.path = path;
            this.title = title;
        }
    }
}
