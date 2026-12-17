package com.brightfuturesoft.dashboard;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Lets the web app switch the announcement service on and off. */
@CapacitorPlugin(name = "Notify", permissions = { @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }) })
public class NotifyPlugin extends Plugin {

    @Override
    public void load() {
        openFrom(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        openFrom(intent);
    }

    // A tapped notification carries the dashboard page to show.
    private void openFrom(Intent intent) {
        String url = intent == null ? null : intent.getStringExtra("url");
        if (url == null) return;
        intent.removeExtra("url");
        notifyListeners("open", new JSObject().put("url", url), true);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionDone");
            return;
        }
        begin(call);
    }

    @PermissionCallback
    private void permissionDone(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) begin(call);
        else call.reject("Notifications are not allowed");
    }

    @SuppressLint("BatteryLife")
    private void begin(PluginCall call) {
        Context context = getContext();
        String url = call.getString("url");
        String token = call.getString("token");
        if (url == null || token == null || !url.startsWith("https://")) {
            call.reject("Invalid settings");
            return;
        }
        NotifyService.prefs(context).edit().putString("url", url).putString("token", token).apply();
        ContextCompat.startForegroundService(context, new Intent(context, NotifyService.class));

        // Without this, Android pauses the checks while the phone sleeps. Asked once.
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (!power.isIgnoringBatteryOptimizations(context.getPackageName()) && !NotifyService.prefs(context).getBoolean("askedBattery", false)) {
            NotifyService.prefs(context).edit().putBoolean("askedBattery", true).apply();
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + context.getPackageName())));
            } catch (Exception ignored) { }
        }
        call.resolve();
    }

    @PluginMethod
    public void hideNotice(PluginCall call) {
        getContext().startActivity(NotifyService.hideSettings(getContext()));
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        NotifyService.prefs(getContext()).edit().remove("url").remove("token").remove("since").apply();
        getContext().stopService(new Intent(getContext(), NotifyService.class));
        call.resolve();
    }
}
