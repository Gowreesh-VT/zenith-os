package com.zenithos.home;

import android.content.res.Resources;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Rect;
import android.graphics.drawable.AdaptiveIconDrawable;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;

/**
 * Local addition (theme square_tiles): an app's logo without its background, Play Store style, for a dark glass tile.
 * An adaptive icon gives its foreground layer; a one-layer icon has the solid colour around its logo removed by a
 * flood fill from the edges. Either way the logo is trimmed and centred with the same margin, so logos line up.
 * Built once per app (Entry.logo); about a millisecond for a 100 px tile.
 */
final class LogoIcon {
    private LogoIcon() {
    }

    static Drawable of(Resources res, Drawable icon, int size) {
        if (icon == null || size <= 0) return icon;
        try {
            Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bmp);
            if (icon instanceof AdaptiveIconDrawable && ((AdaptiveIconDrawable) icon).getForeground() != null) {
                // The foreground is 108 units with the logo in the middle 72: draw it 1.5x so that part fills the bitmap.
                Drawable fg = ((AdaptiveIconDrawable) icon).getForeground();
                int over = size / 4;
                fg.setBounds(-over, -over, size + over, size + over);
                fg.draw(canvas);
            } else {
                Rect old = icon.copyBounds();
                icon.setBounds(0, 0, size, size);
                icon.draw(canvas);
                icon.setBounds(old);
                removeBackground(bmp);
            }
            Bitmap trimmed = fit(bmp, size);
            if (trimmed == null) return icon;   // nothing left: keep the icon as it was
            return new BitmapDrawable(res, trimmed);
        } catch (RuntimeException | OutOfMemoryError e) {
            return icon;
        }
    }

    /** Clear the solid colour that touches the edges (white squares, flat colour cards), leaving the logo. */
    private static void removeBackground(Bitmap bmp) {
        int w = bmp.getWidth(), h = bmp.getHeight();
        int[] px = new int[w * h];
        bmp.getPixels(px, 0, w, 0, 0, w, h);
        // The background is the colour most of the edge has; a transparent or rounded corner is skipped.
        int bg = edgeColour(px, w, h);
        if (Color.alpha(bg) < 200) return;   // already a logo on transparency
        boolean[] seen = new boolean[w * h];
        // The colour of the cleared pixel each one was reached from: a background that shades gradually (a
        // gradient disc or card) is followed step by step, while a logo's sharp edge stops the fill.
        int[] from = new int[w * h];
        int[] stack = new int[w * h * 4 + 8];
        int top = 0;
        for (int x = 0; x < w; x++) {
            from[x] = bg;
            from[(h - 1) * w + x] = bg;
            stack[top++] = x;
            stack[top++] = (h - 1) * w + x;
        }
        for (int y = 0; y < h; y++) {
            from[y * w] = bg;
            from[y * w + w - 1] = bg;
            stack[top++] = y * w;
            stack[top++] = y * w + w - 1;
        }
        int cleared = 0;
        while (top > 0) {
            int i = stack[--top];
            if (seen[i]) continue;
            seen[i] = true;
            int c = px[i];
            if (Color.alpha(c) < 40 || close(c, bg, 60) || (Color.alpha(from[i]) > 0 && close(c, from[i], 14))) {
                px[i] = 0;
                cleared++;
                int x = i % w, y = i / w;
                int fc = Color.alpha(c) < 40 ? from[i] : c;
                if (x > 0 && !seen[i - 1]) { from[i - 1] = fc; stack[top++] = i - 1; }
                if (x < w - 1 && !seen[i + 1]) { from[i + 1] = fc; stack[top++] = i + 1; }
                if (y > 0 && !seen[i - w]) { from[i - w] = fc; stack[top++] = i - w; }
                if (y < h - 1 && !seen[i + w]) { from[i + w] = fc; stack[top++] = i + w; }
                if (top > stack.length - 4) break;
            }
        }
        // A logo that is the background colour all over (it would vanish): keep the icon whole.
        if (cleared > px.length * 0.92) return;
        bmp.setPixels(px, 0, w, 0, 0, w, h);
    }

    private static int edgeColour(int[] px, int w, int h) {
        // The pixel a few in from the top-left and the middle of each edge; the most common opaque one wins.
        int inset = Math.max(1, w / 12);
        int[] samples = {px[inset * w + w / 2], px[(h - 1 - inset) * w + w / 2], px[(h / 2) * w + inset],
                px[(h / 2) * w + w - 1 - inset], px[inset * w + inset]};
        int best = samples[0], bestCount = 0;
        for (int a : samples) {
            int n = 0;
            for (int b : samples) if (close(a, b, 30)) n++;
            if (n > bestCount) {
                bestCount = n;
                best = a;
            }
        }
        return best;
    }

    private static boolean close(int a, int b, int tolerance) {
        return Math.abs(Color.red(a) - Color.red(b)) + Math.abs(Color.green(a) - Color.green(b))
                + Math.abs(Color.blue(a) - Color.blue(b)) <= tolerance;
    }

    /** Crop to the visible logo and centre it in a square of the given size with a 12% margin. */
    private static Bitmap fit(Bitmap bmp, int size) {
        int w = bmp.getWidth(), h = bmp.getHeight();
        int[] px = new int[w * h];
        bmp.getPixels(px, 0, w, 0, 0, w, h);
        int l = w, t = h, r = -1, b = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (Color.alpha(px[y * w + x]) > 24) {
                    if (x < l) l = x;
                    if (x > r) r = x;
                    if (y < t) t = y;
                    if (y > b) b = y;
                }
            }
        }
        if (r < l || b < t) return null;
        int lw = r - l + 1, lh = b - t + 1;
        float room = size * 0.76f;
        float scale = Math.min(room / lw, room / lh);
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        float dw = lw * scale, dh = lh * scale;
        android.graphics.RectF dst = new android.graphics.RectF((size - dw) / 2f, (size - dh) / 2f,
                (size + dw) / 2f, (size + dh) / 2f);
        android.graphics.Paint paint = new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG);
        c.drawBitmap(bmp, new Rect(l, t, r + 1, b + 1), dst, paint);
        bmp.recycle();
        return out;
    }
}
