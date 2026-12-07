package com.flow.voicetyping;

import android.accessibilityservice.AccessibilityService;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import java.util.List;

public class FlowAccessibilityService extends AccessibilityService {

    private static volatile FlowAccessibilityService instance;
    private AccessibilityNodeInfo lastEditableNode;
    private volatile String activeAppPackage = "";
    private volatile boolean sensitiveFieldActive = false;

    public static FlowAccessibilityService getInstance() {
        return instance;
    }

    public static boolean isServiceConnected() {
        return instance != null;
    }

    public String getActiveAppPackage() {
        return activeAppPackage;
    }

    public boolean isSensitiveFieldActive() {
        return sensitiveFieldActive;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;

        CharSequence pkgSeq = event.getPackageName();
        String pkg = pkgSeq != null ? pkgSeq.toString() : "";
        if (!pkg.isEmpty() && !pkg.equals(getPackageName())) {
            activeAppPackage = pkg;
        }

        int eventType = event.getEventType();
        if (eventType == AccessibilityEvent.TYPE_VIEW_FOCUSED
                || eventType == AccessibilityEvent.TYPE_VIEW_CLICKED
                || eventType == AccessibilityEvent.TYPE_VIEW_TEXT_SELECTION_CHANGED
                || eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {

            AccessibilityNodeInfo focused = findCurrentEditableNode(event.getSource());
            if (focused != null) {
                if (focused.isPassword()) {
                    sensitiveFieldActive = true;
                    lastEditableNode = null;
                    FlowFloatingService.notifyFocusState(false, true, activeAppPackage);
                } else {
                    sensitiveFieldActive = false;
                    lastEditableNode = focused;
                    FlowFloatingService.notifyFocusState(true, false, activeAppPackage);
                }
            } else if (eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                sensitiveFieldActive = false;
                FlowFloatingService.notifyFocusState(false, false, activeAppPackage);
            }
        }
    }

    private AccessibilityNodeInfo findCurrentEditableNode(AccessibilityNodeInfo source) {
        if (source != null) {
            if (source.isPassword() || source.isEditable()) {
                return source;
            }
        }

        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root != null) {
            AccessibilityNodeInfo focus = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            if (focus != null && (focus.isEditable() || focus.isPassword())) {
                return focus;
            }
        }

        List<AccessibilityWindowInfo> windows = getWindows();
        if (windows != null) {
            for (AccessibilityWindowInfo win : windows) {
                AccessibilityNodeInfo winRoot = win.getRoot();
                if (winRoot != null) {
                    AccessibilityNodeInfo focus = winRoot.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
                    if (focus != null && (focus.isEditable() || focus.isPassword())) {
                        return focus;
                    }
                }
            }
        }
        return null;
    }

    /**
     * Injects cleaned text directly into the currently focused Android text input field.
     * Preserves existing text at the cursor, tries ACTION_SET_TEXT first, then falls back
     * to Clipboard + ACTION_PASTE for webviews/editors like Chrome, Gmail, and ChatGPT.
     */
    public boolean injectText(String textToInsert) {
        if (textToInsert == null || textToInsert.trim().isEmpty()) {
            return false;
        }
        if (sensitiveFieldActive) {
            return false;
        }

        AccessibilityNodeInfo target = findCurrentEditableNode(null);
        if (target == null && lastEditableNode != null) {
            try {
                if (lastEditableNode.refresh() && lastEditableNode.isEditable() && !lastEditableNode.isPassword()) {
                    target = lastEditableNode;
                }
            } catch (Exception ignored) {
                target = null;
            }
        }

        if (target == null || target.isPassword()) {
            copyToClipboard(textToInsert);
            return false;
        }

        // First try smart cursor-preserving ACTION_SET_TEXT
        try {
            CharSequence existingSeq = target.getText();
            CharSequence hintSeq = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? target.getHintText() : null;
            String existing = existingSeq != null ? existingSeq.toString() : "";
            String hint = hintSeq != null ? hintSeq.toString() : "";

            // Some Android EditTexts expose placeholder/hint as getText() when empty
            boolean isShowingHint = false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                isShowingHint = target.isShowingHintText();
            }
            if (isShowingHint || (!hint.isEmpty() && existing.equals(hint))) {
                existing = "";
            }

            int selStart = target.getTextSelectionStart();
            int selEnd = target.getTextSelectionEnd();

            String updatedText;
            int newCursorPos;

            if (existing.isEmpty()) {
                updatedText = textToInsert;
                newCursorPos = updatedText.length();
            } else if (selStart >= 0 && selEnd >= selStart && selEnd <= existing.length()) {
                String before = existing.substring(0, selStart);
                String after = existing.substring(selEnd);
                String prefixSpace = (!before.isEmpty() && !Character.isWhitespace(before.charAt(before.length() - 1))) ? " " : "";
                String suffixSpace = (!after.isEmpty() && !Character.isWhitespace(after.charAt(0))) ? " " : "";
                updatedText = before + prefixSpace + textToInsert + suffixSpace + after;
                newCursorPos = (before + prefixSpace + textToInsert).length();
            } else {
                String separator = Character.isWhitespace(existing.charAt(existing.length() - 1)) ? "" : " ";
                updatedText = existing + separator + textToInsert;
                newCursorPos = updatedText.length();
            }

            Bundle args = new Bundle();
            args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, updatedText);
            boolean setOk = target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);

            if (setOk) {
                Bundle selArgs = new Bundle();
                selArgs.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, newCursorPos);
                selArgs.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, newCursorPos);
                target.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, selArgs);
                return true;
            }
        } catch (Exception ignored) {
            // Fall through to ACTION_PASTE
        }

        // Fallback: Clipboard + ACTION_PASTE (works great in Chrome, Docs, WebViews, ChatGPT)
        try {
            copyToClipboard(textToInsert);
            target.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
            boolean pasteOk = target.performAction(AccessibilityNodeInfo.ACTION_PASTE);
            if (pasteOk) {
                return true;
            }
        } catch (Exception ignored) {
        }

        copyToClipboard(textToInsert);
        return false;
    }

    public void copyToClipboard(String text) {
        try {
            ClipboardManager clipboard = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (clipboard != null) {
                ClipData clip = ClipData.newPlainText("FLOW Dictation", text);
                clipboard.setPrimaryClip(clip);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        instance = null;
        lastEditableNode = null;
    }
}
