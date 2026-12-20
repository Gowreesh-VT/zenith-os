package com.zenithos.home;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.ViewTreeObserver;

/**
 * Zenith OS: the wallpaper's cut-out subject (wallpaper_fg.png), drawn in front of the clock. The focused app's
 * colour glow (MainActivity's ambient view) lies under this layer, so without help the subject keeps its own colours
 * while the picture around it is tinted, and a seam shows where the layer is clipped. This view paints the same glow
 * over its own pixels only (SRC_ATOP), with the glow's current alpha, so subject and picture tint together.
 */
final class DepthLayer extends View {
    private final Bitmap bitmap;
    private final View glow;
    private final Rect src, dst = new Rect();
    private final Paint atop = new Paint();
    private float drawnAlpha = -1f;
    private Drawable drawnGlow;

    DepthLayer(Context context, Bitmap bitmap, View glow) {
        super(context);
        this.bitmap = bitmap;
        this.glow = glow;
        this.src = new Rect(0, 0, bitmap.getWidth(), bitmap.getHeight());
        atop.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP));
        setFocusable(false);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        // The glow fades and changes colour by animating its own view: redraw when what we copied is stale.
        follow = () -> {
            float alpha = glowAlpha();
            if (alpha != drawnAlpha || (glow != null && glow.getBackground() != drawnGlow)) invalidate();
            return true;
        };
    }

    private final ViewTreeObserver.OnPreDrawListener follow;

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        getViewTreeObserver().addOnPreDrawListener(follow);
    }

    @Override
    protected void onDetachedFromWindow() {
        getViewTreeObserver().removeOnPreDrawListener(follow);
        super.onDetachedFromWindow();
    }

    /** Called when the glow's colour changes without its alpha moving. */
    void glowChanged() {
        invalidate();
    }

    private float glowAlpha() {
        return glow == null || glow.getVisibility() != VISIBLE ? 0f : glow.getAlpha();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        int w = getWidth(), h = getHeight();
        if (w == 0 || h == 0) return;
        dst.set(0, 0, w, h);
        float alpha = glowAlpha();
        Drawable g = glow == null ? null : glow.getBackground();
        drawnAlpha = alpha;
        drawnGlow = g;
        if (g == null || alpha <= 0f) {
            canvas.drawBitmap(bitmap, src, dst, null);
            return;
        }
        int layer = canvas.saveLayer(0, 0, w, h, null);
        canvas.drawBitmap(bitmap, src, dst, null);
        atop.setAlpha(Math.round(alpha * 255));
        int tint = canvas.saveLayer(0, 0, w, h, atop);
        // Same place on screen as the glow view: both start at the top-left of the root.
        Rect keep = g.copyBounds();
        g.setBounds(0, 0, glow.getWidth(), glow.getHeight());
        g.draw(canvas);
        g.setBounds(keep);
        canvas.restoreToCount(tint);
        canvas.restoreToCount(layer);
    }
}
