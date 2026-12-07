package com.flow.voicetyping;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class FlowFloatingService extends Service {

    private static final String CHANNEL_ID = "flow_floating_channel";
    private static final int NOTIFICATION_ID = 4091;

    private static volatile FlowFloatingService instance;

    private WindowManager windowManager;
    private WindowManager.LayoutParams layoutParams;
    private LinearLayout pillContainer;
    private View statusDot;
    private LinearLayout waveContainer;
    private final View[] waveBars = new View[5];
    private TextView labelView;

    private SpeechRecognizer speechRecognizer;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private enum BubbleState {
        IDLE, LISTENING, POLISHING, INJECTING, INJECTED, COPIED, ERROR
    }

    private BubbleState currentState = BubbleState.IDLE;
    private StringBuilder capturedTranscript = new StringBuilder();
    private long recordingStartMs = 0L;
    private boolean userRequestedStop = false;

    public static boolean isRunning() {
        return instance != null;
    }

    public static void notifyFocusState(boolean editableFocused, boolean isSensitive, String appPackage) {
        FlowFloatingService svc = instance;
        if (svc == null) return;
        svc.mainHandler.post(() -> {
            if (svc.pillContainer == null) return;
            if (isSensitive) {
                svc.pillContainer.setVisibility(View.GONE);
            } else {
                svc.pillContainer.setVisibility(View.VISIBLE);
            }
        });
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        startAsForegroundService();
        if (Settings.canDrawOverlays(this)) {
            createFloatingPill();
        } else {
            stopSelf();
        }
    }

    private void startAsForegroundService() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "FLOW Voice Bubble",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps FLOW floating voice bubble active over other apps");
            nm.createNotificationChannel(channel);
        }

        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, launchIntent, pendingFlags);

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("FLOW Voice Assistant Active")
                .setContentText("Tap the floating bubble in any app to speak & inject text")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            boolean hasMic = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED;
            int fgType = hasMic
                    ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                    : ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE;
            startForeground(NOTIFICATION_ID, notification, fgType);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            boolean hasMic = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED;
            if (hasMic) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private int dp(int value) {
        return (int) TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                value,
                getResources().getDisplayMetrics()
        );
    }

    private void createFloatingPill() {
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);

        pillContainer = new LinearLayout(this);
        pillContainer.setOrientation(LinearLayout.HORIZONTAL);
        pillContainer.setGravity(Gravity.CENTER_VERTICAL);
        pillContainer.setPadding(dp(14), dp(10), dp(16), dp(10));
        pillContainer.setElevation(dp(10));

        // Status indicator orb / icon
        statusDot = new View(this);
        LinearLayout.LayoutParams dotParams = new LinearLayout.LayoutParams(dp(10), dp(10));
        dotParams.setMarginEnd(dp(8));
        statusDot.setLayoutParams(dotParams);
        pillContainer.addView(statusDot);

        // Live audio waveform bars (visible while listening)
        waveContainer = new LinearLayout(this);
        waveContainer.setOrientation(LinearLayout.HORIZONTAL);
        waveContainer.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams waveWrapParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, dp(18)
        );
        waveWrapParams.setMarginEnd(dp(8));
        waveContainer.setLayoutParams(waveWrapParams);
        waveContainer.setVisibility(View.GONE);

        for (int i = 0; i < waveBars.length; i++) {
            View bar = new View(this);
            LinearLayout.LayoutParams barParams = new LinearLayout.LayoutParams(dp(3), dp(6));
            barParams.setMarginEnd(i < waveBars.length - 1 ? dp(2) : 0);
            bar.setLayoutParams(barParams);
            GradientDrawable barBg = new GradientDrawable();
            barBg.setColor(Color.WHITE);
            barBg.setCornerRadius(dp(2));
            bar.setBackground(barBg);
            waveBars[i] = bar;
            waveContainer.addView(bar);
        }
        pillContainer.addView(waveContainer);

        // Label text (FLOW / Listening... / Polishing... / Injecting... / ✓ Injected)
        labelView = new TextView(this);
        labelView.setTextColor(Color.WHITE);
        labelView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        labelView.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        labelView.setSingleLine(true);
        labelView.setMaxWidth(dp(190));
        pillContainer.addView(labelView);

        int overlayType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        layoutParams = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
        );

        DisplayMetrics metrics = getResources().getDisplayMetrics();
        layoutParams.gravity = Gravity.TOP | Gravity.START;
        layoutParams.x = metrics.widthPixels - dp(120);
        layoutParams.y = (int) (metrics.heightPixels * 0.62f);

        setupDragAndTapTouchListener();
        applyVisualState(BubbleState.IDLE, "FLOW");

        try {
            windowManager.addView(pillContainer, layoutParams);
        } catch (Exception e) {
            stopSelf();
        }
    }

    private void setupDragAndTapTouchListener() {
        pillContainer.setOnTouchListener(new View.OnTouchListener() {
            private int initialX, initialY;
            private float initialTouchX, initialTouchY;
            private long touchDownTime;
            private boolean moved;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = layoutParams.x;
                        initialY = layoutParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        touchDownTime = System.currentTimeMillis();
                        moved = false;
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        int dx = Math.round(event.getRawX() - initialTouchX);
                        int dy = Math.round(event.getRawY() - initialTouchY);
                        if (Math.abs(dx) > dp(6) || Math.abs(dy) > dp(6)) {
                            moved = true;
                        }
                        if (moved) {
                            layoutParams.x = initialX + dx;
                            layoutParams.y = initialY + dy;
                            try {
                                windowManager.updateViewLayout(pillContainer, layoutParams);
                            } catch (Exception ignored) {
                            }
                        }
                        return true;

                    case MotionEvent.ACTION_UP:
                        long pressMs = System.currentTimeMillis() - touchDownTime;
                        if (!moved && pressMs < 450) {
                            onBubbleTapped();
                        } else if (!moved && pressMs >= 700) {
                            // Long press opens FLOW app settings
                            Intent openApp = new Intent(FlowFloatingService.this, MainActivity.class);
                            openApp.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                            startActivity(openApp);
                        } else if (moved) {
                            snapToHorizontalEdge();
                        }
                        return true;
                }
                return false;
            }
        });
    }

    private void snapToHorizontalEdge() {
        if (windowManager == null || pillContainer == null) return;
        DisplayMetrics metrics = getResources().getDisplayMetrics();
        int mid = metrics.widthPixels / 2;
        int width = pillContainer.getWidth();
        layoutParams.x = (layoutParams.x + width / 2 < mid) ? dp(10) : Math.max(dp(10), metrics.widthPixels - width - dp(10));
        try {
            windowManager.updateViewLayout(pillContainer, layoutParams);
        } catch (Exception ignored) {
        }
    }

    private void applyVisualState(BubbleState state, String labelText) {
        currentState = state;
        mainHandler.post(() -> {
            if (pillContainer == null) return;

            int bgColor;
            int borderColor;
            int dotColor;
            boolean showWave = false;

            switch (state) {
                case LISTENING:
                    bgColor = Color.parseColor("#E61A1020");
                    borderColor = Color.parseColor("#FF5C78");
                    dotColor = Color.parseColor("#FF5C78");
                    showWave = true;
                    break;
                case POLISHING:
                    bgColor = Color.parseColor("#E616142A");
                    borderColor = Color.parseColor("#8B7CFF");
                    dotColor = Color.parseColor("#8B7CFF");
                    break;
                case INJECTING:
                    bgColor = Color.parseColor("#E613222A");
                    borderColor = Color.parseColor("#38BDF8");
                    dotColor = Color.parseColor("#38BDF8");
                    break;
                case INJECTED:
                case COPIED:
                    bgColor = Color.parseColor("#E60D291E");
                    borderColor = Color.parseColor("#35C98A");
                    dotColor = Color.parseColor("#35C98A");
                    break;
                case ERROR:
                    bgColor = Color.parseColor("#E62A1216");
                    borderColor = Color.parseColor("#FF5C68");
                    dotColor = Color.parseColor("#FF5C68");
                    break;
                case IDLE:
                default:
                    bgColor = Color.parseColor("#EA12121C");
                    borderColor = Color.parseColor("#6C5CE7");
                    dotColor = Color.parseColor("#8B7CFF");
                    break;
            }

            GradientDrawable bg = new GradientDrawable();
            bg.setColor(bgColor);
            bg.setCornerRadius(dp(28));
            bg.setStroke(dp(2), borderColor);
            pillContainer.setBackground(bg);

            GradientDrawable dotBg = new GradientDrawable();
            dotBg.setShape(GradientDrawable.OVAL);
            dotBg.setColor(dotColor);
            statusDot.setBackground(dotBg);
            statusDot.setVisibility(showWave ? View.GONE : View.VISIBLE);

            waveContainer.setVisibility(showWave ? View.VISIBLE : View.GONE);
            labelView.setText(labelText);
        });
    }

    private void updateWaveformBars(float rmsdB) {
        mainHandler.post(() -> {
            if (currentState != BubbleState.LISTENING) return;
            float normalized = Math.max(0f, Math.min(1f, (rmsdB + 2f) / 12f));
            float[] weights = {0.55f, 0.9f, 1.0f, 0.85f, 0.6f};
            for (int i = 0; i < waveBars.length; i++) {
                int heightPx = dp(4) + Math.round(dp(14) * normalized * weights[i]);
                LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) waveBars[i].getLayoutParams();
                lp.height = Math.max(dp(4), Math.min(dp(18), heightPx));
                waveBars[i].setLayoutParams(lp);
            }
        });
    }

    private void onBubbleTapped() {
        if (currentState == BubbleState.LISTENING) {
            userRequestedStop = true;
            stopListeningAndProcess();
        } else if (currentState == BubbleState.IDLE
                || currentState == BubbleState.INJECTED
                || currentState == BubbleState.COPIED
                || currentState == BubbleState.ERROR) {
            startListening();
        }
    }

    private String resolveSpeechLocale() {
        SharedPreferences prefs = getSharedPreferences(FlowTextCleaner.PREFS_NAME, MODE_PRIVATE);
        String lang = prefs.getString("preferredLanguage", "English (US)");
        if ("Hindi".equalsIgnoreCase(lang)) return "hi-IN";
        if ("Hinglish".equalsIgnoreCase(lang) || "English (India)".equalsIgnoreCase(lang)) return "en-IN";
        return "en-US";
    }

    private void startListening() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            applyVisualState(BubbleState.ERROR, "Allow Mic");
            Toast.makeText(this, "Please allow Microphone permission inside FLOW app", Toast.LENGTH_SHORT).show();
            scheduleIdleReset(2200);
            return;
        }

        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            applyVisualState(BubbleState.ERROR, "No Speech Engine");
            scheduleIdleReset(2200);
            return;
        }

        capturedTranscript = new StringBuilder();
        recordingStartMs = System.currentTimeMillis();
        userRequestedStop = false;

        mainHandler.post(() -> {
            destroyRecognizer();
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    applyVisualState(BubbleState.LISTENING, "Listening...");
                }

                @Override
                public void onBeginningOfSpeech() {
                }

                @Override
                public void onRmsChanged(float rmsdB) {
                    updateWaveformBars(rmsdB);
                }

                @Override
                public void onBufferReceived(byte[] buffer) {
                }

                @Override
                public void onEndOfSpeech() {
                }

                @Override
                public void onError(int error) {
                    String existing = capturedTranscript.toString().trim();
                    if (!existing.isEmpty()) {
                        processAndInject(existing);
                    } else if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                        applyVisualState(BubbleState.ERROR, "Didn't catch that");
                        scheduleIdleReset(1800);
                    } else {
                        applyVisualState(BubbleState.ERROR, "Mic Busy");
                        scheduleIdleReset(1800);
                    }
                }

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> matches = results != null
                            ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                    if (matches != null && !matches.isEmpty()) {
                        String best = matches.get(0).trim();
                        if (!best.isEmpty()) {
                            capturedTranscript = new StringBuilder(best);
                        }
                    }
                    String finalRaw = capturedTranscript.toString().trim();
                    if (!finalRaw.isEmpty()) {
                        processAndInject(finalRaw);
                    } else {
                        applyVisualState(BubbleState.IDLE, "FLOW");
                    }
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    ArrayList<String> partial = partialResults != null
                            ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                    if (partial != null && !partial.isEmpty()) {
                        String text = partial.get(0).trim();
                        if (!text.isEmpty()) {
                            capturedTranscript = new StringBuilder(text);
                            String preview = text.length() > 22 ? "..." + text.substring(text.length() - 20) : text;
                            applyVisualState(BubbleState.LISTENING, preview);
                        }
                    }
                }

                @Override
                public void onEvent(int eventType, Bundle params) {
                }
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, resolveSpeechLocale());
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L);

            applyVisualState(BubbleState.LISTENING, "Listening...");
            try {
                speechRecognizer.startListening(intent);
            } catch (Exception e) {
                applyVisualState(BubbleState.ERROR, "Mic Error");
                scheduleIdleReset(1800);
            }
        });
    }

    private void stopListeningAndProcess() {
        mainHandler.post(() -> {
            if (speechRecognizer != null) {
                try {
                    speechRecognizer.stopListening();
                } catch (Exception ignored) {
                }
            }
            String existing = capturedTranscript.toString().trim();
            if (!existing.isEmpty()) {
                processAndInject(existing);
            } else {
                applyVisualState(BubbleState.POLISHING, "Polishing...");
            }
        });
    }

    private void processAndInject(String rawTranscript) {
        if (currentState == BubbleState.POLISHING || currentState == BubbleState.INJECTING) {
            return;
        }
        destroyRecognizer();
        applyVisualState(BubbleState.POLISHING, "Polishing...");

        int durationSec = Math.max(1, (int) ((System.currentTimeMillis() - recordingStartMs) / 1000L));
        FlowAccessibilityService acc = FlowAccessibilityService.getInstance();
        String pkg = acc != null ? acc.getActiveAppPackage() : "";
        String friendlyAppName = mapPackageToAppName(pkg);

        executor.execute(() -> {
            String cleaned = FlowTextCleaner.cleanText(this, rawTranscript, friendlyAppName);
            if (cleaned.isEmpty()) {
                cleaned = rawTranscript;
            }
            final String finalText = cleaned;

            saveHistoryEntry(rawTranscript, finalText, durationSec, friendlyAppName);

            mainHandler.post(() -> {
                applyVisualState(BubbleState.INJECTING, "Injecting...");

                mainHandler.postDelayed(() -> {
                    FlowAccessibilityService service = FlowAccessibilityService.getInstance();
                    boolean injected = false;
                    if (service != null) {
                        injected = service.injectText(finalText);
                    } else {
                        copyFallback(finalText);
                    }

                    if (injected) {
                        applyVisualState(BubbleState.INJECTED, "✓ Injected");
                    } else {
                        copyFallback(finalText);
                        applyVisualState(BubbleState.COPIED, "✓ Copied");
                        Toast.makeText(
                                this,
                                "Text copied! Enable FLOW Accessibility for automatic injection.",
                                Toast.LENGTH_SHORT
                        ).show();
                    }
                    scheduleIdleReset(2000);
                }, 220);
            });
        });
    }

    private void copyFallback(String text) {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText("FLOW Dictation", text));
            }
        } catch (Exception ignored) {
        }
    }

    private void saveHistoryEntry(String raw, String cleaned, int durationSeconds, String appSource) {
        try {
            SharedPreferences prefs = getSharedPreferences(FlowTextCleaner.PREFS_NAME, MODE_PRIVATE);
            if (!prefs.getBoolean("historyEnabled", true)) return;

            String existingStr = prefs.getString("nativeHistoryJson", "[]");
            JSONArray list = new JSONArray(existingStr);

            SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            iso.setTimeZone(TimeZone.getTimeZone("UTC"));

            JSONObject entry = new JSONObject();
            entry.put("id", "native_" + System.currentTimeMillis());
            entry.put("transcript", raw);
            entry.put("finalText", cleaned);
            entry.put("language", prefs.getString("preferredLanguage", "English (US)"));
            entry.put("wordCount", cleaned.trim().isEmpty() ? 0 : cleaned.trim().split("\\s+").length);
            entry.put("durationSeconds", durationSeconds);
            entry.put("createdAt", iso.format(new Date()));
            entry.put("appSource", appSource);
            entry.put("styleUsed", prefs.getString("preferredStyle", "Casual"));

            JSONArray updated = new JSONArray();
            updated.put(entry);
            for (int i = 0; i < Math.min(list.length(), 49); i++) {
                updated.put(list.get(i));
            }

            prefs.edit().putString("nativeHistoryJson", updated.toString()).apply();
        } catch (Exception ignored) {
        }
    }

    private String mapPackageToAppName(String pkg) {
        if (pkg == null || pkg.isEmpty()) return "Android App";
        String lower = pkg.toLowerCase(Locale.US);
        if (lower.contains("whatsapp")) return "WhatsApp";
        if (lower.contains("instagram")) return "Instagram";
        if (lower.contains("gm")) return "Gmail";
        if (lower.contains("chrome")) return "Chrome";
        if (lower.contains("docs")) return "Google Docs";
        if (lower.contains("openai")) return "ChatGPT";
        if (lower.contains("telegram")) return "Telegram";
        if (lower.contains("slack")) return "Slack";
        if (lower.contains("messaging") || lower.contains("mms")) return "Messages";
        return "Android App";
    }

    private void scheduleIdleReset(long delayMs) {
        mainHandler.postDelayed(() -> {
            if (currentState != BubbleState.LISTENING && currentState != BubbleState.POLISHING) {
                applyVisualState(BubbleState.IDLE, "FLOW");
            }
        }, delayMs);
    }

    private void destroyRecognizer() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
                speechRecognizer.destroy();
            } catch (Exception ignored) {
            }
            speechRecognizer = null;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        instance = null;
        destroyRecognizer();
        executor.shutdownNow();
        if (windowManager != null && pillContainer != null) {
            try {
                windowManager.removeView(pillContainer);
            } catch (Exception ignored) {
            }
            pillContainer = null;
        }
    }
}
