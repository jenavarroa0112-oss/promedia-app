package com.promedia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class PromediaWidget extends AppWidgetProvider {

    public static final String PREFS_NAME = "PromediaWidgetPrefs";
    public static final String KEY_AVERAGE = "widget_average";
    public static final String KEY_PROGRESS = "widget_progress";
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
        int progress = Math.max(0, Math.min(100, prefs.getInt(KEY_PROGRESS, 0)));
        int atRisk = prefs.getInt(KEY_AT_RISK, -1);
        int streak = Math.max(0, prefs.getInt(KEY_STREAK, 0));

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_promedia);

        // Promedio general y barra dinámica
        views.setTextViewText(R.id.widget_average, average);
        views.setProgressBar(R.id.widget_progress, 100, average.equals("—") ? 0 : progress, false);

        // Materias en riesgo y subtítulo
        if (atRisk < 0) {
            views.setTextViewText(R.id.widget_at_risk, "—");
            views.setTextViewText(R.id.widget_risk_subtitle, "Sin registros");
        } else if (atRisk == 0) {
            views.setTextViewText(R.id.widget_at_risk, "0");
            views.setTextViewText(R.id.widget_risk_subtitle, "Todo al día");
        } else {
            views.setTextViewText(R.id.widget_at_risk, String.valueOf(atRisk));
            views.setTextViewText(R.id.widget_risk_subtitle, "Requieren atención");
        }

        // Racha sin emojis
        String streakText = streak + (streak == 1 ? " día" : " días");
        views.setTextViewText(R.id.widget_streak, streakText);

        // Tap en encabezado abre el dashboard
        Intent dashIntent = new Intent(context, MainActivity.class);
        dashIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent dashPending = PendingIntent.getActivity(
            context, 0, dashIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_header, dashPending);

        // Tap en "Registrar nota" abre /materias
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
            new ComponentName(context, PromediaWidget.class)
        );
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateWidget(context, manager, id);
            }
        }
    }
}
