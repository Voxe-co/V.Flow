package com.flow.voicetyping;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.text.TextUtils;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "FlowNative")
public class FlowNativePlugin extends Plugin {

    private static final int REQ_RUNTIME_PERMISSIONS = 7101;

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();

        boolean micGranted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        boolean overlayGranted = Settings.canDrawOverlays(ctx);
        boolean accessibilityEnabled = isAccessibilityEnabled(ctx);
        boolean notificationsGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationsGranted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        boolean bubbleRunning = FlowFloatingService.isRunning();

        ret.put("isNativeAndroid", true);
        ret.put("microphoneGranted", micGranted);
        ret.put("overlayGranted", overlayGranted);
        ret.put("accessibilityEnabled", accessibilityEnabled);
        ret.put("notificationsGranted", notificationsGranted);
        ret.put("bubbleRunning", bubbleRunning);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestMicrophonePermission(PluginCall call) {
        Context ctx = getContext();
        List<String> needed = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.RECORD_AUDIO);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS);
        }

        if (!needed.isEmpty() && getActivity() != null) {
            ActivityCompat.requestPermissions(
                    getActivity(),
                    needed.toArray(new String[0]),
                    REQ_RUNTIME_PERMISSIONS
            );
        }

        JSObject ret = new JSObject();
        ret.put("requested", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context ctx = getContext();
        if (!Settings.canDrawOverlays(ctx)) {
            Intent intent = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + ctx.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
        }
        JSObject ret = new JSObject();
        ret.put("overlayGranted", Settings.canDrawOverlays(ctx));
        call.resolve(ret);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);

        JSObject ret = new JSObject();
        ret.put("opened", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void startFloatingBubble(PluginCall call) {
        Context ctx = getContext();
        if (!Settings.canDrawOverlays(ctx)) {
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("reason", "OVERLAY_PERMISSION_REQUIRED");
            call.resolve(ret);
            return;
        }

        Intent serviceIntent = new Intent(ctx, FlowFloatingService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ctx.startForegroundService(serviceIntent);
        } else {
            ctx.startService(serviceIntent);
        }

        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopFloatingBubble(PluginCall call) {
        Context ctx = getContext();
        Intent serviceIntent = new Intent(ctx, FlowFloatingService.class);
        ctx.stopService(serviceIntent);

        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncConfig(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(FlowTextCleaner.PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();

        if (call.hasOption("preferredLanguage")) {
            editor.putString("preferredLanguage", call.getString("preferredLanguage", "English (US)"));
        }
        if (call.hasOption("outputScript")) {
            editor.putString("outputScript", call.getString("outputScript", "Latin / Roman"));
        }
        if (call.hasOption("cleanupIntensity")) {
            editor.putString("cleanupIntensity", call.getString("cleanupIntensity", "Balanced"));
        }
        if (call.hasOption("preferredStyle")) {
            editor.putString("preferredStyle", call.getString("preferredStyle", "Casual"));
        }
        if (call.hasOption("autoPunctuation")) {
            editor.putBoolean("autoPunctuation", Boolean.TRUE.equals(call.getBoolean("autoPunctuation", true)));
        }
        if (call.hasOption("historyEnabled")) {
            editor.putBoolean("historyEnabled", Boolean.TRUE.equals(call.getBoolean("historyEnabled", true)));
        }
        if (call.hasOption("dictionaryJson")) {
            editor.putString("dictionaryJson", call.getString("dictionaryJson", "[]"));
        }
        if (call.hasOption("snippetsJson")) {
            editor.putString("snippetsJson", call.getString("snippetsJson", "[]"));
        }
        if (call.hasOption("apiBaseUrl")) {
            editor.putString("apiBaseUrl", call.getString("apiBaseUrl", FlowTextCleaner.DEFAULT_API_BASE));
        }

        editor.apply();

        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumeNativeHistory(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(FlowTextCleaner.PREFS_NAME, Context.MODE_PRIVATE);
        String historyJson = prefs.getString("nativeHistoryJson", "[]");
        prefs.edit().putString("nativeHistoryJson", "[]").apply();

        JSObject ret = new JSObject();
        ret.put("recordsJson", historyJson);
        call.resolve(ret);
    }

    private boolean isAccessibilityEnabled(Context context) {
        if (FlowAccessibilityService.isServiceConnected()) {
            return true;
        }
        try {
            int enabled = Settings.Secure.getInt(
                    context.getContentResolver(),
                    Settings.Secure.ACCESSIBILITY_ENABLED,
                    0
            );
            if (enabled != 1) return false;
            String settingValue = Settings.Secure.getString(
                    context.getContentResolver(),
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            );
            if (settingValue == null) return false;
            ComponentName expected = new ComponentName(context, FlowAccessibilityService.class);
            TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
            splitter.setString(settingValue);
            while (splitter.hasNext()) {
                String comp = splitter.next();
                if (comp.equalsIgnoreCase(expected.flattenToString())
                        || comp.equalsIgnoreCase(expected.flattenToShortString())) {
                    return true;
                }
            }
        } catch (Exception ignored) {
        }
        return false;
    }
}
