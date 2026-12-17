package com.brightfuturesoft.dashboard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

/** Starts the announcement service again after a restart or an app update. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        boolean expected = Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action);
        if (expected && NotifyService.prefs(context).contains("token")) {
            ContextCompat.startForegroundService(context, new Intent(context, NotifyService.class));
        }
    }
}
