package net.sn.fetchplayer.ui

import android.animation.ValueAnimator
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.SweepGradient
import android.graphics.drawable.Drawable
import android.view.animation.LinearInterpolator

/**
 * Animated circular Nord-palette aurora ring that rotates smoothly around the Companion avatar.
 */
class NordAuroraRingDrawable(private val strokeWidthPx: Float) : Drawable() {

    private val colors = intArrayOf(
        Color.parseColor("#88C0D0"), // Nord8 - Frost Cyan
        Color.parseColor("#8FBCBB"), // Nord7 - Teal
        Color.parseColor("#A3BE8C"), // Nord14 - Aurora Green
        Color.parseColor("#EBCB8B"), // Nord13 - Aurora Yellow
        Color.parseColor("#B48EAD"), // Nord15 - Aurora Purple
        Color.parseColor("#5E81AC"), // Nord10 - Deep Blue
        Color.parseColor("#81A1C1"), // Nord9 - Frost Blue
        Color.parseColor("#88C0D0")  // Wrap seamlessly
    )

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = strokeWidthPx
    }

    private val rect = RectF()
    private val shaderMatrix = Matrix()
    private var sweepGradient: SweepGradient? = null
    private var angle = 0f

    private val animator = ValueAnimator.ofFloat(0f, 360f).apply {
        duration = 3600L
        repeatCount = ValueAnimator.INFINITE
        repeatMode = ValueAnimator.RESTART
        interpolator = LinearInterpolator()
        addUpdateListener {
            angle = it.animatedValue as Float
            invalidateSelf()
        }
    }

    fun start() {
        if (!animator.isStarted) animator.start()
    }

    fun stop() {
        animator.cancel()
    }

    override fun onBoundsChange(bounds: android.graphics.Rect) {
        super.onBoundsChange(bounds)
        val half = strokeWidthPx / 2f
        rect.set(
            bounds.left + half,
            bounds.top + half,
            bounds.right - half,
            bounds.bottom - half
        )
        sweepGradient = SweepGradient(rect.centerX(), rect.centerY(), colors, null)
    }

    override fun draw(canvas: Canvas) {
        val shader = sweepGradient ?: return
        shaderMatrix.setRotate(angle, rect.centerX(), rect.centerY())
        shader.setLocalMatrix(shaderMatrix)
        paint.shader = shader
        canvas.drawOval(rect, paint)
    }

    override fun setAlpha(alpha: Int) {
        paint.alpha = alpha
    }

    override fun setColorFilter(colorFilter: ColorFilter?) {
        paint.colorFilter = colorFilter
    }

    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}
