package com.zenithos.home;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Zenith OS: the dock's ••• tile (theme dock_menu). A dark panel over Home with every wallpaper as a picture to
 * pick, and shortcuts to the lock screen and launcher settings. A pick is saved as the on-TV wallpaper choice
 * (Config.WALLPAPER_CHOICE_KEY) and Home rebuilds on resume, bringing that picture's own cut-out and lock screen
 * (WallpaperRotation.companion). Thumbnails are decoded small, off the main thread.
 */
public class ZenithMenuActivity extends Activity {
    /** Result extra: what Home should open after the panel closes ("settings"). */
    static final String EXTRA_OPEN = "open";
    static final String OPEN_SETTINGS = "settings";

    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean closed;
    private SharedPreferences choices;
    private float density;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        density = getResources().getDisplayMetrics().density;
        choices = getSharedPreferences(Config.SETTINGS_NAME, MODE_PRIVATE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xE6080A0E);
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(56), dp(40), dp(56), dp(40));
        root.addView(panel, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));

        panel.addView(title(getString(R.string.menu_wallpapers)));
        HorizontalScrollView scroller = new HorizontalScrollView(this);
        scroller.setHorizontalScrollBarEnabled(false);
        // Room around the row so a focused picture's zoom and white frame are not cut off at the edges.
        scroller.setClipToPadding(false);
        scroller.setClipChildren(false);
        scroller.setPadding(dp(16), dp(16), dp(16), dp(16));
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setClipChildren(false);
        row.setPadding(dp(8), dp(8), dp(8), dp(8));
        panel.setClipChildren(false);
        scroller.addView(row);
        panel.addView(scroller);

        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        actions.setPadding(dp(8), dp(16), 0, 0);
        actions.addView(action(getString(R.string.menu_lock_screen), v -> {
            startActivity(new Intent(this, ClockActivity.class));
            finish();
        }));
        actions.addView(action(getString(R.string.launcher_settings), v -> {
            setResult(RESULT_OK, new Intent().putExtra(EXTRA_OPEN, OPEN_SETTINGS));
            finish();
        }));
        panel.addView(actions);
        setContentView(root);
        View firstAction = actions.getChildAt(0);
        firstAction.setId(View.generateViewId());

        List<Pick> picks = picks();
        String current = choices.getString(Config.WALLPAPER_CHOICE_KEY, null);
        View focus = null;
        List<ImageView> thumbs = new ArrayList<>();
        for (Pick p : picks) {
            View cell = cell(p, thumbs);
            // Down from any picture reaches the buttons, even from one that has no button below it.
            cell.setNextFocusDownId(firstAction.getId());
            row.addView(cell);
            boolean selected = p.choice == null ? current == null : p.choice.equals(current);
            if (selected) {
                cell.findViewWithTag("tick").setVisibility(View.VISIBLE);
                focus = cell;
            }
        }
        if (focus == null && row.getChildCount() > 0) focus = row.getChildAt(0);
        if (focus == null) focus = actions.getChildAt(0);
        focus.requestFocus();
        loadThumbnails(picks, thumbs);
    }

    @Override
    protected void onDestroy() {
        closed = true;
        super.onDestroy();
    }

    /** One wallpaper to offer: the file, and the choice it saves (null: the theme's own wallpaper.jpg). */
    private static final class Pick {
        final File file;
        final String choice;
        final String label;

        Pick(File file, String choice, String label) {
            this.file = file;
            this.choice = choice;
            this.label = label;
        }
    }

    private List<Pick> picks() {
        List<Pick> picks = new ArrayList<>();
        File dir = Config.dir(this);
        if (dir == null) return picks;
        File single = new File(dir, Config.WALLPAPER_NAME);
        if (single.isFile() && single.length() > 0) {
            picks.add(new Pick(single, null, getString(R.string.wallpaper_theme_default)));
        }
        for (File f : WallpaperRotation.images(new File(dir, ThemeFiles.WALLPAPERS))) {
            picks.add(new Pick(f, f.getName(), label(f.getName())));
        }
        return picks;
    }

    /** "periya-kovil_dusk.jpg" becomes "Periya kovil dusk". */
    static String label(String fileName) {
        String base = WallpaperRotation.baseName(fileName).replace('_', ' ').replace('-', ' ').trim();
        if (base.isEmpty()) return fileName;
        return base.substring(0, 1).toUpperCase(Locale.ROOT) + base.substring(1);
    }

    private View cell(Pick p, List<ImageView> thumbs) {
        int w = dp(240), h = dp(135);
        LinearLayout cell = new LinearLayout(this);
        cell.setOrientation(LinearLayout.VERTICAL);
        cell.setFocusable(true);
        cell.setClickable(true);
        cell.setPadding(dp(4), dp(4), dp(4), dp(8));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.rightMargin = dp(20);
        cell.setLayoutParams(lp);

        FrameLayout frame = new FrameLayout(this);
        ImageView image = new ImageView(this);
        image.setScaleType(ImageView.ScaleType.CENTER_CROP);
        image.setBackgroundColor(0xFF1A1E26);
        image.setClipToOutline(true);
        GradientDrawable outline = new GradientDrawable();
        outline.setCornerRadius(dp(10));
        image.setBackground(outline);
        image.getBackground().setTint(0xFF1A1E26);
        frame.addView(image, new FrameLayout.LayoutParams(w, h));
        TextView tick = new TextView(this);
        tick.setTag("tick");
        tick.setText("\u2713");
        tick.setTextColor(Color.WHITE);
        tick.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        tick.setGravity(Gravity.CENTER);
        GradientDrawable badge = new GradientDrawable();
        badge.setShape(GradientDrawable.OVAL);
        badge.setColor(0xCC2F7BF6);
        tick.setBackground(badge);
        tick.setVisibility(View.GONE);
        FrameLayout.LayoutParams tickLp = new FrameLayout.LayoutParams(dp(28), dp(28), Gravity.TOP | Gravity.END);
        tickLp.setMargins(0, dp(8), dp(8), 0);
        frame.addView(tick, tickLp);
        cell.addView(frame);
        thumbs.add(image);

        TextView name = new TextView(this);
        name.setText(p.label);
        name.setTextColor(0xCCFFFFFF);
        name.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        name.setSingleLine(true);
        name.setPadding(dp(2), dp(8), 0, 0);
        name.setMaxWidth(w);
        cell.addView(name);

        GradientDrawable ring = new GradientDrawable();
        ring.setCornerRadius(dp(10));
        ring.setStroke(dp(3), Color.WHITE);
        cell.setOnFocusChangeListener((v, focused) -> {
            // The frame is drawn on the picture itself, so the scroller can never cut part of it off.
            image.setForeground(focused ? ring : null);
            v.animate().scaleX(focused ? 1.06f : 1f).scaleY(focused ? 1.06f : 1f).setDuration(120).start();
            name.setTextColor(focused ? Color.WHITE : 0xCCFFFFFF);
        });
        cell.setOnClickListener(v -> apply(p));
        return cell;
    }

    private void apply(Pick p) {
        SharedPreferences.Editor edit = choices.edit();
        if (p.choice == null) edit.remove(Config.WALLPAPER_CHOICE_KEY);
        else edit.putString(Config.WALLPAPER_CHOICE_KEY, p.choice);
        // Home rebuilds in onResume when this count moved (MainActivity.settingsRevision).
        edit.putLong(Config.SETTINGS_REVISION_KEY, choices.getLong(Config.SETTINGS_REVISION_KEY, 0) + 1).apply();
        finish();
    }

    private void loadThumbnails(List<Pick> picks, List<ImageView> thumbs) {
        int targetWidth = dp(240);
        new Thread(() -> {
            for (int i = 0; i < picks.size() && !closed; i++) {
                Bitmap bmp = decodeSmall(picks.get(i).file, targetWidth);
                ImageView view = thumbs.get(i);
                if (bmp != null) main.post(() -> { if (!closed) view.setImageBitmap(bmp); });
            }
        }, "zenith-thumbs").start();
    }

    static Bitmap decodeSmall(File file, int targetWidth) {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(file.getPath(), bounds);
        if (bounds.outWidth <= 0) return null;
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = 1;
        while (bounds.outWidth / (opts.inSampleSize * 2) >= targetWidth) opts.inSampleSize *= 2;
        opts.inPreferredConfig = Bitmap.Config.RGB_565;
        try {
            return BitmapFactory.decodeFile(file.getPath(), opts);
        } catch (OutOfMemoryError e) {
            return null;
        }
    }

    private TextView title(String text) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(Color.WHITE);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24);
        t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        t.setPadding(dp(8), 0, 0, 0);
        return t;
    }

    private TextView action(String text, View.OnClickListener click) {
        TextView b = new TextView(this);
        b.setText(text);
        b.setTextColor(Color.WHITE);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        b.setPadding(dp(22), dp(10), dp(22), dp(10));
        b.setFocusable(true);
        b.setClickable(true);
        StateListDrawable bg = new StateListDrawable();
        bg.addState(new int[] {android.R.attr.state_focused}, pill(0xFFFFFFFF));
        bg.addState(new int[] {}, pill(0x33FFFFFF));
        b.setBackground(bg);
        b.setOnFocusChangeListener((v, focused) -> ((TextView) v).setTextColor(focused ? 0xFF101418 : Color.WHITE));
        b.setOnClickListener(click);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.rightMargin = dp(16);
        b.setLayoutParams(lp);
        return b;
    }

    private GradientDrawable pill(int color) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(24));
        return d;
    }


    private int dp(int v) {
        return Math.round(v * density);
    }
}
