package com.promedia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.Intent;
import android.app.PendingIntent;
import android.widget.RemoteViews;

public class PromediaWidget extends AppWidgetProvider {

    public static final String PREFS_NAME = "PromediaWidgetPrefs";
    public static final String KEY_AVERAGE = "widget_average";
    public static final String KEY_AT_RISK = "widget_at_risk";
    public static final String KEY_STREAK = "widget_streak";
    public static final String KEY_LAST_UPDATED = "widget_last_updated";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, widgetId);
        }
    }

    public static void updateWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        String average = prefs.getString(KEY_AVERAGE, "—");
        int atRisk = prefs.getInt(KEY_AT_RISK, -1);
        int streak = prefs.getInt(KEY_STREAK, 0);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_promedia);

        // Promedio general
        views.setTextViewText(R.id.widget_average, average.equals("—") ? "—" : average);

        // Materias en riesgo
        String atRiskText;
        if (atRisk < 0) {
            atRiskText = "—";
        } else if (atRisk == 0) {
            atRiskText = "✅ Ninguna";
        } else {
            atRiskText = "⚠ " + atRisk;
        }
        views.setTextViewText(R.id.widget_at_risk, atRiskText);

        // Racha
        String streakText = streak > 0 ? "🔥 " + streak + (streak == 1 ? " día" : " días") : "—";
        views.setTextViewText(R.id.widget_streak, streakText);

        // Intent: tap en el título abre la app en el dashboard
        Intent dashIntent = new Intent(context, MainActivity.class);
        dashIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent dashPending = PendingIntent.getActivity(
            context, 0, dashIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_title, dashPending);

        // Intent: botón "Registrar nota" abre la app en /materias
        Intent registerIntent = new Intent(context, MainActivity.class);
        registerIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        registerIntent.putExtra("deeplink", "/materias");
        PendingIntent registerPending = PendingIntent.getActivity(
            context, 1, registerIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_register, registerPending);

        manager.updateAppWidget(widgetId, views);
    }

    /** Llamado desde WidgetBridgePlugin para refrescar todos los widgets activos. */
    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(
            new android.content.ComponentName(context, PromediaWidget.class)
        );
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateWidget(context, manager, id);
            }
        }
    }
}
