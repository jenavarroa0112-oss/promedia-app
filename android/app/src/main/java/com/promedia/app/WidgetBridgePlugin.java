package com.promedia.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    private static volatile String pendingRoute = null;
    private static volatile WidgetBridgePlugin activeInstance = null;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
    }

    public static void setPendingRouteFromIntent(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("deeplink");
        if (route != null && !route.isEmpty()) {
            intent.removeExtra("deeplink");
            pendingRoute = route;
            WidgetBridgePlugin instance = activeInstance;
            if (instance != null) {
                JSObject payload = new JSObject();
                payload.put("route", route);
                instance.notifyListeners("widgetDeepLink", payload, true);
            }
        }
    }

    @PluginMethod
    public void consumePendingRoute(PluginCall call) {
        String route = pendingRoute;
        pendingRoute = null;
        JSObject result = new JSObject();
        result.put("route", route);
        call.resolve(result);
    }

    @PluginMethod
    public void updateData(PluginCall call) {
        Context context = getContext();

        String average = call.getString("average", "—");
        int progressPercent = call.getInt("progressPercent", 0);
        int atRisk = call.getInt("atRisk", -1);
        int streak = call.getInt("streak", 0);
        String lastUpdated = call.getString("lastUpdated", "");

        SharedPreferences.Editor editor = context
            .getSharedPreferences(PromediaWidget.PREFS_NAME, Context.MODE_PRIVATE)
            .edit();
        editor.putString(PromediaWidget.KEY_AVERAGE, average);
        editor.putInt(PromediaWidget.KEY_PROGRESS, progressPercent);
        editor.putInt(PromediaWidget.KEY_AT_RISK, atRisk);
        editor.putInt(PromediaWidget.KEY_STREAK, streak);
        editor.putString(PromediaWidget.KEY_LAST_UPDATED, lastUpdated);
        editor.apply();

        // Refrescar los widgets en pantalla
        PromediaWidget.refreshAll(context);

        call.resolve();
    }
}
