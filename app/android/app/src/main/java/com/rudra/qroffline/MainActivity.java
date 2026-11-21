package com.rudra.qroffline;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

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

    @Override
    public void onCreate(Bundle savedInstanceState) {
        /* Android 15+ draws every app edge to edge whether it asks or not. Doing
           it deliberately on older releases too keeps one layout rule instead of
           two, and the insets listener below gives the page a normal viewport. */
        EdgeToEdge.enable(this);
        registerPlugin(QrNativePlugin.class);
        super.onCreate(savedInstanceState);

        contentRoot = findViewById(android.R.id.content);
        webView = getBridge() == null ? null : getBridge().getWebView();

        if (contentRoot != null && webView != null) {
            ViewCompat.setOnApplyWindowInsetsListener(contentRoot, (view, insets) -> {
                Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                );

                /* From Android 11 the window no longer shrinks for the keyboard,
                   so the inset has to become padding. Older releases still resize
                   the content area, and padding there would leave a gap. */
                int bottom = bars.bottom;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    bottom = Math.max(bottom, insets.getInsets(WindowInsetsCompat.Type.ime()).bottom);
                }

                /* Pad rather than consume: the page keeps a viewport that starts
                   below the status bar and ends above the navigation bar, so the
                   tab bar and the settings sheet stay reachable. */
                webView.setPadding(bars.left, bars.top, bars.right, bottom);
                return insets;
            });
            ViewCompat.requestApplyInsets(contentRoot);
        }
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
