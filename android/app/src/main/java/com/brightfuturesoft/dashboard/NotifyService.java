package com.brightfuturesoft.dashboard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/** Stays running and asks the company server for new announcements, without Firebase. */
public class NotifyService extends Service {
    private static final int SECONDS = 300;
    static final String QUIET = "running";
    private static final String NEWS = "announcements";
    private ScheduledExecutorService timer;
    private PowerManager.WakeLock awake;

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("notify", Context.MODE_PRIVATE);
    }

    // The phone's own switch for the permanent notice; announcements stay on.
    static Intent hideSettings(Context context) {
        Intent settings = Build.VERSION.SDK_INT >= 26
                ? new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_CHANNEL_ID, QUIET)
                : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + context.getPackageName()));
        return settings.putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(QUIET, "Running in background", NotificationManager.IMPORTANCE_MIN));
            manager.createNotificationChannel(new NotificationChannel(NEWS, "Announcements", NotificationManager.IMPORTANCE_HIGH));
        }
        // Android requires a visible notice for a service that keeps running.
        Notification running = new NotificationCompat.Builder(this, QUIET)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("BFS notifications are on")
                .setContentText("Tap, then switch this off to hide it")
                .setContentIntent(PendingIntent.getActivity(this, 1, hideSettings(this), PendingIntent.FLAG_IMMUTABLE))
                .setOngoing(true)
                .build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, running, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, running);

        awake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bfs:notify");
        awake.acquire();
        timer = Executors.newSingleThreadScheduledExecutor();
        timer.scheduleWithFixedDelay(this::check, 0, SECONDS, TimeUnit.SECONDS);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Opening the app checks at once instead of waiting for the next round.
        if (timer != null && !timer.isShutdown()) timer.execute(this::check);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        if (timer != null) timer.shutdownNow();
        if (awake != null && awake.isHeld()) awake.release();
        super.onDestroy();
    }

    private void check() {
        SharedPreferences saved = prefs(this);
        String url = saved.getString("url", null);
        String token = saved.getString("token", null);
        if (url == null || token == null) {
            stopSelf();
            return;
        }
        HttpURLConnection connection = null;
        try {
            String since = saved.getString("since", "");
            connection = (HttpURLConnection) new URL(url + "?since=" + Uri.encode(since)).openConnection();
            connection.setRequestProperty("X-Device-Token", token);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(15000);
            int status = connection.getResponseCode();
            if (status == 401) { // signed out or account disabled
                saved.edit().remove("url").remove("token").remove("since").apply();
                stopSelf();
                return;
            }
            if (status != 200) return;
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            try (InputStream in = connection.getInputStream()) {
                byte[] part = new byte[4096];
                for (int n; (n = in.read(part)) > 0; ) body.write(part, 0, n);
            }
            JSONArray list = new JSONObject(body.toString("UTF-8")).getJSONObject("data").getJSONArray("messages");
            for (int i = 0; i < list.length(); i++) {
                JSONObject message = list.getJSONObject(i);
                show(message);
                saved.edit().putString("since", message.getString("at")).apply();
            }
        } catch (Exception ignored) {
            // No network or a server hiccup: the next check catches up.
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void show(JSONObject message) throws Exception {
        int id = message.getString("id").hashCode();
        Intent open = new Intent(this, MainActivity.class)
                .putExtra("url", message.optString("url", "/dashboard/home"))
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String text = message.getString("body");
        getSystemService(NotificationManager.class).notify(id, new NotificationCompat.Builder(this, NEWS)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(message.getString("title"))
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setContentIntent(tap)
                .setAutoCancel(true)
                .build());
    }
}
