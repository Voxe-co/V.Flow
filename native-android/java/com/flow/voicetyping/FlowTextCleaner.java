package com.flow.voicetyping;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

public class FlowTextCleaner {

    public static final String PREFS_NAME = "flow_native_prefs";
    public static final String DEFAULT_API_BASE = "https://ais-pre-ugahy7im7blsup7ihyqoxo-1048607977525.asia-southeast1.run.app";

    public static String cleanText(Context context, String rawTranscript, String appContext) {
        if (rawTranscript == null || rawTranscript.trim().isEmpty()) {
            return "";
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String language = prefs.getString("preferredLanguage", "English (US)");
        String outputScript = prefs.getString("outputScript", "Latin / Roman");
        String intensity = prefs.getString("cleanupIntensity", "Balanced");
        String style = prefs.getString("preferredStyle", "Casual");
        boolean autoPunctuation = prefs.getBoolean("autoPunctuation", true);
        String dictionaryJson = prefs.getString("dictionaryJson", "[]");
        String snippetsJson = prefs.getString("snippetsJson", "[]");
        String apiBase = prefs.getString("apiBaseUrl", DEFAULT_API_BASE);

        // Try live Gemini AI cleanup backend first (fast 5s timeout)
        if (apiBase != null && !apiBase.trim().isEmpty()) {
            try {
                URL url = new URL(apiBase.replaceAll("/+$", "") + "/api/cleanup");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(4500);
                conn.setReadTimeout(7500);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");

                JSONObject payload = new JSONObject();
                payload.put("transcript", rawTranscript);
                payload.put("language", language);
                payload.put("outputScript", outputScript);
                payload.put("intensity", intensity);
                payload.put("style", style);
                payload.put("autoPunctuation", autoPunctuation);
                payload.put("appContext", appContext != null ? appContext : "");
                payload.put("customDictionary", new JSONArray(dictionaryJson));
                payload.put("snippets", new JSONArray(snippetsJson));

                byte[] body = payload.toString().getBytes(StandardCharsets.UTF_8);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(body);
                }

                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader br = new BufferedReader(
                            new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            sb.append(line);
                        }
                    }
                    JSONObject resp = new JSONObject(sb.toString());
                    if (resp.optBoolean("success", false)) {
                        String cleaned = resp.optString("cleaned", "").trim();
                        if (!cleaned.isEmpty()) {
                            return cleaned;
                        }
                    }
                }
                conn.disconnect();
            } catch (Exception ignored) {
                // Fall back seamlessly to instant on-device smart cleanup
            }
        }

        return localSmartCleanup(rawTranscript, intensity, dictionaryJson, snippetsJson);
    }

    public static String localSmartCleanup(
            String rawTranscript,
            String intensity,
            String dictionaryJson,
            String snippetsJson
    ) {
        String text = rawTranscript.trim();
        if (text.isEmpty()) return "";

        // 1. Expand enabled custom snippets
        try {
            JSONArray snippets = new JSONArray(snippetsJson);
            for (int i = 0; i < snippets.length(); i++) {
                JSONObject s = snippets.getJSONObject(i);
                boolean enabled = s.optBoolean("isEnabled", true);
                String trigger = s.optString("triggerPhrase", "").trim();
                String expansion = s.optString("expansionText", "");
                if (enabled && !trigger.isEmpty() && !expansion.isEmpty()) {
                    Pattern p = Pattern.compile("\\b" + Pattern.quote(trigger) + "\\b", Pattern.CASE_INSENSITIVE);
                    text = p.matcher(text).replaceAll(java.util.regex.Matcher.quoteReplacement(expansion));
                }
            }
        } catch (Exception ignored) {
        }

        // 2. Apply personal dictionary replacements
        try {
            JSONArray dict = new JSONArray(dictionaryJson);
            for (int i = 0; i < dict.length(); i++) {
                JSONObject d = dict.getJSONObject(i);
                String orig = d.optString("originalWord", "").trim();
                String pref = d.optString("preferredSpelling", "").trim();
                if (!orig.isEmpty() && !pref.isEmpty()) {
                    Pattern p = Pattern.compile("\\b" + Pattern.quote(orig) + "\\b", Pattern.CASE_INSENSITIVE);
                    text = p.matcher(text).replaceAll(java.util.regex.Matcher.quoteReplacement(pref));
                }
            }
        } catch (Exception ignored) {
        }

        // 3. Smart backtracking for common spoken self-corrections
        text = text.replaceAll(
                "(?i)(\\b\\d+(?::\\d+)?\\s*(?:AM|PM)?)\\s*,?\\s*(?:actually|no\\s*,?\\s*sorry)\\s*,?\\s*(?:make\\s+(?:that|it)\\s+)?(\\d+(?::\\d+)?\\s*(?:AM|PM)?)",
                "$2"
        );
        text = text.replaceAll(
                "(?i)(\\b\\d[\\d,]*)\\s*[.,]?\\s*(?:no\\s*,?\\s*sorry|actually)\\s*,?\\s*(?:make\\s+(?:that|it)\\s+)?(\\d[\\d,]*)",
                "$2"
        );
        text = text.replaceAll(
                "(?i)(to\\s+\\w+)\\s*,?\\s*(?:actually\\s+send\\s+it\\s+to|no\\s*,?\\s*sorry\\s*,?\\s*to)\\s+(\\w+)",
                "to $2"
        );

        // 4. Filler word removal and immediate repetition cleanup
        if (!"Minimal".equalsIgnoreCase(intensity)) {
            text = text.replaceAll("(?i)\\b(?:um+|uh+|hmm+|er+|ah+|you know)\\b[,\\s]*", " ");
            text = text.replaceAll("(?i)\\b(\\w+(?:\\s+\\w+){0,2})[,\\s]+\\1\\b", "$1");
        }

        // 5. Normalize whitespace & punctuation spacing
        text = text.replaceAll("[ \\t]+", " ")
                .replaceAll("\\s+([.,!?;:])", "$1")
                .trim();

        // 6. Capitalize first character and ensure trailing punctuation
        if (!text.isEmpty()) {
            text = Character.toUpperCase(text.charAt(0)) + text.substring(1);
            char last = text.charAt(text.length() - 1);
            if (!text.contains("\n") && last != '.' && last != '!' && last != '?') {
                text = text + ".";
            }
        }

        return text;
    }
}
