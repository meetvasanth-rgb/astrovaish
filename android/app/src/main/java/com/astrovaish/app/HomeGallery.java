package com.astrovaish.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Rect;
import android.util.AttributeSet;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.accessibility.AccessibilityManager;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;

public final class HomeGallery extends HorizontalScrollView {
    private static final long ROTATION_DELAY_MS = 4_000;

    interface PageListener {
        void onPageChanged(int index, int count);
    }

    private LinearLayout cards;
    private boolean portraitStrip;
    private boolean heroCarousel;
    private boolean rotationEnabled;
    private boolean rotationScheduled;
    private boolean touching;
    private boolean snappedOnRelease;
    private int viewportWidth;
    private int gestureStartPage;
    private int gestureStartOffset;
    private float gestureStartX;
    private float gestureStartY;
    private final int touchSlop;
    private int displayedPage = -1;
    private PageListener pageListener;
    private final Rect visibleBounds = new Rect();
    private final Runnable advance = () -> {
        rotationScheduled = false;
        if (canRotate()) {
            if (heroCarousel) goToPage((page() + 1) % cards.getChildCount());
            else moveInStrip(1);
        }
        refreshRotation();
    };

    public HomeGallery(Context context, AttributeSet attrs) {
        super(context, attrs);
        touchSlop = ViewConfiguration.get(context).getScaledTouchSlop();
    }

    @Override
    protected void onFinishInflate() {
        super.onFinishInflate();
        cards = (LinearLayout) getChildAt(0);
        portraitStrip = getId() == R.id.home_astrologer_gallery;
        heroCarousel = getId() == R.id.home_hero_gallery;
        rotationEnabled = portraitStrip || heroCarousel;
        setLayoutDirection(LAYOUT_DIRECTION_LTR);
        cards.setClipChildren(false);
        cards.setClipToPadding(false);
        for (int index = 0; index < cards.getChildCount(); index++) {
            View card = cards.getChildAt(index);
            card.setClipToOutline(true);
            card.setAccessibilityDelegate(new AccessibilityDelegate() {
                @Override
                public void onInitializeAccessibilityNodeInfo(View host, AccessibilityNodeInfo info) {
                    super.onInitializeAccessibilityNodeInfo(host, info);
                    info.setClassName(Button.class.getName());
                }
            });
        }
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        int width = MeasureSpec.getSize(widthSpec);
        if (width > 0 && width != viewportWidth) {
            viewportWidth = width;
            int visibleEdge = dp(44);
            int cardWidth = heroCarousel ? width
                : portraitStrip ? Math.min(dp(160), Math.max(dp(112), (int) (width * .43f)))
                : Math.max(1, width - visibleEdge);
            cards.setPaddingRelative(0, 0, portraitStrip ? 0 : width - cardWidth, 0);
            for (int index = 0; index < cards.getChildCount(); index++) {
                LinearLayout.LayoutParams params =
                    (LinearLayout.LayoutParams) cards.getChildAt(index).getLayoutParams();
                params.width = cardWidth;
                params.setMarginEnd(!heroCarousel && index < cards.getChildCount() - 1 ? dp(10) : 0);
            }
        }
        super.onMeasure(widthSpec, heightSpec);
    }

    @Override
    protected void onLayout(boolean changed, int left, int top, int right, int bottom) {
        boolean preservePage = changed && pageWidth() > 0;
        int current = page();
        super.onLayout(changed, left, top, right, bottom);
        if (preservePage) scrollTo(cardAt(current).getLeft(), 0);
        updateCards();
        refreshRotation();
    }

    @Override
    public void onVisibilityAggregated(boolean isVisible) {
        super.onVisibilityAggregated(isVisible);
        refreshRotation();
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        super.onWindowVisibilityChanged(visibility);
        refreshRotation();
    }

    @Override
    protected void onDetachedFromWindow() {
        stopRotation();
        super.onDetachedFromWindow();
    }

    @Override
    public void requestChildFocus(View child, View focused) {
        super.requestChildFocus(child, focused);
        refreshRotation();
    }

    @Override
    public void clearChildFocus(View child) {
        super.clearChildFocus(child);
        post(this::refreshRotation);
    }

    @Override
    protected void onScrollChanged(int x, int y, int oldX, int oldY) {
        super.onScrollChanged(x, y, oldX, oldY);
        updateCards();
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        int action = event.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            gestureStartPage = page();
            gestureStartOffset = getScrollX();
            gestureStartX = event.getX();
            gestureStartY = event.getY();
            snappedOnRelease = false;
            touching = true;
            stopRotation();
        }
        boolean handled = super.dispatchTouchEvent(event);
        if (action == MotionEvent.ACTION_UP && !snappedOnRelease) {
            if (heroCarousel || portraitStrip) {
                float horizontal = gestureStartX - event.getX();
                float vertical = gestureStartY - event.getY();
                if (Math.abs(horizontal) >= Math.max(touchSlop, dp(24)) && Math.abs(horizontal) > Math.abs(vertical)) {
                    advanceFromGesture(horizontal > 0 ? 1 : -1);
                } else {
                    restoreGesturePosition();
                }
            } else {
                int distance = getScrollX() - cardAt(gestureStartPage).getLeft();
                int target = Math.abs(distance) >= pageWidth() / 4
                    ? gestureStartPage + Integer.signum(distance) : gestureStartPage;
                goToPage(target);
            }
        } else if (action == MotionEvent.ACTION_CANCEL) {
            restoreGesturePosition();
        }
        if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
            touching = false;
            refreshRotation();
        }
        return handled;
    }

    @Override
    public void fling(int velocityX) {
        int direction = Integer.signum(velocityX);
        snappedOnRelease = true;
        if (heroCarousel || portraitStrip) {
            advanceFromGesture(direction);
            return;
        }
        int current = page();
        int target = current == gestureStartPage ? current + direction : current;
        goToPage(target);
    }

    void moveBy(int amount) {
        goToPage(page() + amount);
    }

    private void advanceFromGesture(int direction) {
        if (heroCarousel) {
            goToPage(Math.floorMod(gestureStartPage + direction, cards.getChildCount()));
        } else {
            moveInStrip(direction, gestureStartOffset);
        }
    }

    private void restoreGesturePosition() {
        if (portraitStrip) scrollToCard(gestureStartOffset);
        else goToPage(gestureStartPage);
    }

    boolean isRotationEnabled() {
        return rotationEnabled;
    }

    void setRotationEnabled(boolean enabled) {
        rotationEnabled = enabled;
        refreshRotation();
    }

    boolean supportsAutomaticRotation() {
        return ValueAnimator.areAnimatorsEnabled()
            && !getContext().getSystemService(AccessibilityManager.class).isTouchExplorationEnabled();
    }

    void refreshRotation() {
        if (!canRotate()) {
            stopRotation();
        } else if (!rotationScheduled) {
            rotationScheduled = true;
            postDelayed(advance, ROTATION_DELAY_MS);
        }
    }

    private boolean canRotate() {
        return rotationEnabled && !touching && isShown() && isAttachedToWindow()
            && getWindowVisibility() == VISIBLE && !hasFocus() && pageWidth() > 0
            && cards.getWidth() > getWidth()
            && getLocalVisibleRect(visibleBounds) && visibleBounds.height() >= getHeight() * 0.4f
            && supportsAutomaticRotation();
    }

    private void stopRotation() {
        removeCallbacks(advance);
        rotationScheduled = false;
    }

    void setPageListener(PageListener listener) {
        pageListener = listener;
        displayedPage = -1;
        updateCards();
    }

    void setCardAction(int id, Runnable action) {
        View card = findViewById(id);
        card.setOnClickListener(view -> {
            snappedOnRelease = true;
            if (portraitStrip || card == cardAt(page())) {
                action.run();
            } else {
                goToPage(cards.indexOfChild(card));
            }
        });
    }

    private void goToPage(int index) {
        if (cards == null || cards.getChildCount() == 0) return;
        scrollToCard(cardAt(boundedPage(index)).getLeft());
    }

    private void moveInStrip(int direction) {
        moveInStrip(direction, getScrollX());
    }

    private void moveInStrip(int direction, int from) {
        final int step = pageWidth();
        final int limit = Math.max(0, cards.getWidth() - getWidth());
        if (step == 0 || limit == 0) return;
        int target = Math.max(0, Math.min(limit, (Math.round((float) from / step) + direction) * step));
        if (direction > 0 && from >= limit - 2) target = 0;
        if (direction < 0 && from >= limit - 2) target = Math.max(0, ((limit - 3) / step) * step);
        if (direction < 0 && from <= 2) target = limit;
        scrollToCard(target);
    }

    private void scrollToCard(int target) {
        if (target == getScrollX()) return;
        if (ValueAnimator.areAnimatorsEnabled()) {
            smoothScrollTo(target, 0);
        } else {
            scrollTo(target, 0);
        }
    }

    private int page() {
        int step = pageWidth();
        return step > 0 ? boundedPage(Math.round((float) getScrollX() / step)) : 0;
    }

    private int pageWidth() {
        return cards != null && cards.getChildCount() > 1 ? cardAt(1).getLeft() : 0;
    }

    private int boundedPage(int index) {
        return Math.max(0, Math.min(cards.getChildCount() - 1, index));
    }

    private View cardAt(int index) {
        return cards.getChildAt(index);
    }

    private void updateCards() {
        if (portraitStrip || cards == null || cards.getChildCount() < 2) return;
        int current = page();
        int step = pageWidth();
        if (step > 0 && !heroCarousel) {
            for (int index = 0; index < cards.getChildCount(); index++) {
                View card = cardAt(index);
                float naturalX = card.getLeft() - getScrollX();
                float progress = naturalX / step;
                float depth = Math.max(0, progress);
                float stackX = dp(6) + (progress < 0 ? naturalX : dp(12) * depth);
                card.setTranslationX(stackX - naturalX);
                card.setTranslationY(dp(4) * depth);
                card.setScaleX(1 - 0.018f * depth);
                card.setScaleY(1 - 0.018f * depth);
                card.setRotation(progress < 0 ? Math.max(-8, 8 * progress) : depth);
                card.setAlpha(Math.max(0, Math.min(1, 1 + progress)));
                card.setTranslationZ(dp(4) * (cards.getChildCount() - index));
            }
        }
        if (current != displayedPage) {
            displayedPage = current;
            for (int index = 0; index < cards.getChildCount(); index++) {
                View card = cardAt(index);
                card.setFocusable(index == current);
                card.setImportantForAccessibility(index == current
                    ? IMPORTANT_FOR_ACCESSIBILITY_AUTO : IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
            }
            if (pageListener != null) pageListener.onPageChanged(current, cards.getChildCount());
        }
    }

    private int dp(int units) {
        return Math.round(units * getResources().getDisplayMetrics().density);
    }
}
