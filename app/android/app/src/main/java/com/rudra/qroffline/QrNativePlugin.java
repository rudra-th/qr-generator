package com.rudra.qroffline;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.MimeTypeMap;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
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
            File dir = new File(getContext().getCacheDir(), "share");
            if (!dir.exists() && !dir.mkdirs()) {
                throw new IOException("Could not create the share folder");
            }

            File file = new File(dir, name);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }

            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                file
            );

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
