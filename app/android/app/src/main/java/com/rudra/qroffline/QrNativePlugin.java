package com.rudra.qroffline;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.net.wifi.WifiNetworkSuggestion;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.MimeTypeMap;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * The few things a WebView cannot do on its own: hand a link to another app,
 * write a finished PNG/SVG to Downloads, and open the system share sheet.
 * Every method is a no-op on the web because js/native.js only installs the
 * bridge when Capacitor reports a native platform.
 */
@CapacitorPlugin(name = "QrNative")
public class QrNativePlugin extends Plugin {

    private static final Set<String> BLOCKED_SCHEMES = new HashSet<>(Arrays.asList(
        "javascript", "data", "vbscript", "file", "blob", "about", "content",
        "intent", "android-app", "chrome", "chrome-extension", "view-source",
        "jar", "wyciwyg", "res", "resource", "mhtml"
    ));

    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.trim().isEmpty()) {
            call.reject("Missing url");
            return;
        }

        Uri uri = Uri.parse(url.trim());
        String scheme = uri.getScheme() == null
            ? "" : uri.getScheme().toLowerCase(Locale.ROOT);

        if (scheme.isEmpty() || BLOCKED_SCHEMES.contains(scheme)) {
            call.reject("This link cannot be opened");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        getActivity().runOnUiThread(() -> {
            try {
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception error) {
                call.reject("No app can open this link", error);
            }
        });
    }

    @PluginMethod
    public void setTheme(PluginCall call) {
        String color = call.getString("color", "#f6f3ec");
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));

        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).applyThemeChrome(color, dark);
        }
        call.resolve();
    }

    /* The navigation bar is no longer padded natively, so the page asks for
       its height to reserve room for it inside the dock. */
    @PluginMethod
    public void getBottomInset(PluginCall call) {
        JSObject result = new JSObject();
        int css = getActivity() instanceof MainActivity
            ? ((MainActivity) getActivity()).getBottomInsetCss()
            : 0;
        result.put("cssPx", css);
        call.resolve(result);
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String data = call.getString("base64");
        if (data == null || data.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        String name = safeName(call.getString("name", "qr-code.png"));
        String mime = call.getString("mime", mimeFor(name));

        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            Uri saved = writeToDownloads(name, mime, bytes);

            JSObject result = new JSObject();
            result.put("uri", saved == null ? "" : saved.toString());
            result.put("name", name);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not save the file", error);
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String data = call.getString("base64");
        if (data == null || data.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        String name = safeName(call.getString("name", "qr-code.png"));
        String mime = call.getString("mime", mimeFor(name));

        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            Uri uri = writeToCache(name, bytes);

            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(send, "Share QR code");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

            getActivity().runOnUiThread(() -> {
                try {
                    getContext().startActivity(chooser);
                    call.resolve();
                } catch (Exception error) {
                    call.reject("Could not open the share sheet", error);
                }
            });
        } catch (Exception error) {
            call.reject("Could not share the file", error);
        }
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.trim().isEmpty()) {
            call.reject("Nothing to share");
            return;
        }

        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, text);
        send.putExtra(Intent.EXTRA_SUBJECT, call.getString("title", "QR code"));

        Intent chooser = Intent.createChooser(send, "Share");
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        getActivity().runOnUiThread(() -> {
            try {
                getContext().startActivity(chooser);
                call.resolve();
            } catch (Exception error) {
                call.reject("Could not open the share sheet", error);
            }
        });
    }

    /* Opens a file we just wrote, in whatever app claims its MIME type. The
       contact import screen needs this: a .vcf sitting in Downloads is never
       offered to the user, which is why Save contact felt dead. Falls back to
       the share sheet when nothing can view it. */
    @PluginMethod
    public void viewFile(PluginCall call) {
        String data = call.getString("base64");
        if (data == null || data.isEmpty()) {
            call.reject("Missing file data");
            return;
        }

        String name = safeName(call.getString("name", "file.dat"));
        String mime = call.getString("mime", mimeFor(name));

        Uri uri;
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            uri = writeToCache(name, bytes);
        } catch (Exception error) {
            call.reject("Could not prepare the file", error);
            return;
        }

        Intent view = new Intent(Intent.ACTION_VIEW);
        view.setDataAndType(uri, mime);
        view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

        getActivity().runOnUiThread(() -> {
            try {
                getContext().startActivity(view);
                JSObject opened = new JSObject();
                opened.put("opened", "view");
                call.resolve(opened);
            } catch (Exception missing) {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(mime);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                Intent chooser = Intent.createChooser(send, "Open file");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                try {
                    getContext().startActivity(chooser);
                    JSObject opened = new JSObject();
                    opened.put("opened", "share");
                    call.resolve(opened);
                } catch (Exception error) {
                    call.reject("No app can open this file", error);
                }
            }
        });
    }

    /* 1. Adds a Wi-Fi network through Android's own "add network" screen.
       The suggestion is persisted as a normal saved network, so it survives
       this app and reconnects later. No runtime permission is needed: the
       Settings activity holds the privilege, not us. WEP and passphrases
       outside 8-63 characters cannot be expressed this way and reject with
       "unsupported" so the web layer can fall back to copying the password. */
    @PluginMethod
    public void joinWifi(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("unsupported", "unsupported");
            return;
        }

        String ssid = call.getString("ssid");
        if (ssid == null || ssid.trim().isEmpty()) {
            call.reject("Missing network name", "invalid");
            return;
        }

        String pass = call.getString("pass", "");
        String sec = call.getString("sec", "WPA");
        boolean hidden = Boolean.TRUE.equals(call.getBoolean("hidden", false));

        WifiNetworkSuggestion.Builder builder = new WifiNetworkSuggestion.Builder()
            .setSsid(ssid)
            .setIsHiddenSsid(hidden);

        if (!"nopass".equalsIgnoreCase(sec)) {
            if ("WEP".equalsIgnoreCase(sec)) {
                call.reject("WEP networks cannot be added this way", "unsupported");
                return;
            }
            if (pass == null || pass.length() < 8 || pass.length() > 63) {
                call.reject("A WPA password is 8 to 63 characters", "unsupported");
                return;
            }
            builder.setWpa2Passphrase(pass);
        }

        ArrayList<WifiNetworkSuggestion> networks = new ArrayList<>();
        networks.add(builder.build());

        Intent intent = new Intent(Settings.ACTION_WIFI_ADD_NETWORKS);
        intent.putExtra(Settings.EXTRA_WIFI_NETWORK_LIST, networks);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        getActivity().runOnUiThread(() -> {
            try {
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception error) {
                call.reject("This device has no add-network screen", "unsupported");
            }
        });
    }

    /* The guaranteed path: open the Wi-Fi list so the user can pick the
       network themselves. A system screen has no URL, so it is a button. */
    @PluginMethod
    public void openWifiSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        getActivity().runOnUiThread(() -> {
            try {
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception error) {
                call.reject("Could not open Wi-Fi settings", error);
            }
        });
    }

    /* A WebView has no permission prompt for navigator.clipboard, so the web
       API can never be granted there. Reading the clip natively is the only
       way Paste can work inside the APK. Returns an image as bytes, or text. */
    @PluginMethod
    public void readClipboard(PluginCall call) {
        JSObject result = new JSObject();
        result.put("kind", "empty");

        ClipboardManager manager =
            (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        if (manager == null || !manager.hasPrimaryClip()) {
            call.resolve(result);
            return;
        }

        ClipData clip = manager.getPrimaryClip();
        if (clip == null || clip.getItemCount() == 0) {
            call.resolve(result);
            return;
        }

        ClipData.Item item = clip.getItemAt(0);
        Uri uri = item == null ? null : item.getUri();
        String mime = uri == null ? null : getContext().getContentResolver().getType(uri);

        if (uri != null && (mime == null || mime.startsWith("image/"))) {
            try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                if (in != null) {
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    byte[] chunk = new byte[8192];
                    int read;
                    while ((read = in.read(chunk)) != -1) {
                        buffer.write(chunk, 0, read);
                    }

                    byte[] bytes = buffer.toByteArray();
                    if (bytes.length > 0) {
                        result.put("kind", "image");
                        result.put("mime", mime == null ? "image/png" : mime);
                        result.put("base64", Base64.encodeToString(bytes, Base64.NO_WRAP));
                        call.resolve(result);
                        return;
                    }
                }
            } catch (Exception ignored) {
                /* Fall through to text: some apps put a URI and a label. */
            }
        }

        CharSequence text = item == null ? null : item.coerceToText(getContext());
        if (text != null && text.length() > 0) {
            result.put("kind", "text");
            result.put("text", text.toString());
        }
        call.resolve(result);
    }

    private Uri writeToCache(String name, byte[] bytes) throws IOException {
        File dir = new File(getContext().getCacheDir(), "share");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create the share folder");
        }

        File file = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }

        return FileProvider.getUriForFile(
            getContext(),
            getContext().getPackageName() + ".fileprovider",
            file
        );
    }

    private Uri writeToDownloads(String name, String mime, byte[] bytes) throws IOException {
        Context context = getContext();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            values.put(MediaStore.Downloads.IS_PENDING, 1);

            Uri uri = context.getContentResolver()
                .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IOException("Downloads refused the file");

            try (OutputStream out = context.getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IOException("No output stream");
                out.write(bytes);
            }

            values.clear();
            values.put(MediaStore.Downloads.IS_PENDING, 0);
            context.getContentResolver().update(uri, values, null, null);
            return uri;
        }

        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create Downloads");
        }

        File file = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }
        MediaScannerConnection.scanFile(
            context,
            new String[]{file.getAbsolutePath()},
            new String[]{mime},
            null
        );
        return Uri.fromFile(file);
    }

    private static String safeName(String name) {
        String cleaned = name.replaceAll("[^A-Za-z0-9._-]", "_");
        return cleaned.isEmpty() ? "qr-code.png" : cleaned;
    }

    private static String mimeFor(String name) {
        String extension = MimeTypeMap.getFileExtensionFromUrl(name);
        String mime = extension == null
            ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
        return mime == null ? "application/octet-stream" : mime;
    }
}
