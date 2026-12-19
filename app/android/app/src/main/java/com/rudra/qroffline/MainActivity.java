package com.rudra.qroffline;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private View contentRoot;
    private View webView;
    private View webFrame;
    private int bottomInsetPx;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(QrNativePlugin.class);
        super.onCreate(savedInstanceState);

        /* Android 15+ draws every app edge to edge whether it asks or not. Doing
           it deliberately on older releases too keeps one layout rule instead of
           two, and the insets listener below gives the page a normal viewport.
           Called after super so the window is built from the no-action-bar
           theme; enabling it earlier installs the decor too soon. */
        EdgeToEdge.enable(this);

        contentRoot = findViewById(android.R.id.content);
        webView = getBridge() == null ? null : getBridge().getWebView();
        /* Padding on a WebView does not inset the rendered page — the native
           renderer paints over it. The container around it does. */
        webFrame = webView != null && webView.getParent() instanceof View
            ? (View) webView.getParent()
            : null;

        if (contentRoot != null && webFrame != null) {
            ViewCompat.setOnApplyWindowInsetsListener(contentRoot, (view, insets) -> {
                Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                );

                /* adjustResize still shrinks the window for the keyboard, so
                   adding the IME inset here too would leave a dead band. The
                   bottom bar is the exception: the WebView runs all the way
                   under it so the dock's own background reaches the screen
                   edge, and the page gets the inset in CSS pixels instead. */
                webFrame.setPadding(bars.left, bars.top, bars.right, 0);
                bottomInsetPx = bars.bottom;
                pushBottomInset();
                return insets;
            });
            ViewCompat.requestApplyInsets(contentRoot);
        }
    }

    /** The navigation/gesture bar height in CSS pixels, for the page's dock. */
    public int getBottomInsetCss() {
        float density = getResources().getDisplayMetrics().density;
        return density > 0 ? Math.round(bottomInsetPx / density) : 0;
    }

    private void pushBottomInset() {
        if (!(webView instanceof WebView)) return;
        final WebView view = (WebView) webView;
        final String script =
            "window.__qrSetInsetBottom && window.__qrSetInsetBottom(" + getBottomInsetCss() + ")";
        view.post(() -> view.evaluateJavascript(script, null));
    }

    /**
     * Called from js/native.js whenever the in-app theme resolves, so the strip
     * behind the padded WebView matches the page and the bar icons stay legible.
     */
    public void applyThemeChrome(String color, boolean dark) {
        int parsed;
        try {
            parsed = Color.parseColor(color);
        } catch (Exception error) {
            parsed = dark ? 0xFF121110 : 0xFFF6F3EC;
        }

        final int background = parsed;
        runOnUiThread(() -> {
            if (contentRoot != null) contentRoot.setBackgroundColor(background);
            if (webFrame != null) webFrame.setBackgroundColor(background);
            if (webView != null) webView.setBackgroundColor(background);

            Window window = getWindow();
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                window.setNavigationBarContrastEnforced(false);
            }

            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
            controller.setAppearanceLightStatusBars(!dark);
            controller.setAppearanceLightNavigationBars(!dark);
        });
    }
}
