package com.perfectstack.game

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.window.OnBackInvokedDispatcher
import kotlin.math.ceil

class MainActivity : Activity() {
    private var web: WebView? = null
    private var rewardAds: RewardAds? = null
    private var safeTopPx = 0
    private var pageReady = false
    private var backPending = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val gameWeb = WebView(this)
        web = gameWeb
        gameWeb.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        gameWeb.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) {
                if (url == GAME_URL) {
                    pageReady = true
                    publishSafeTop()
                }
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = true
        }

        val gameAds = RewardAds(this, gameWeb)
        rewardAds = gameAds
        val content = gameAds.contentView()
        setContentView(content)
        configureInsets(content)
        gameWeb.loadUrl(GAME_URL)

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, ::handleGameBack
            )
        }
    }

    // Draw the game behind the status bar. Keep side cutouts and the navigation
    // bar outside the native content (including the separate test-ad footer).
    @Suppress("DEPRECATION")
    private fun configureInsets(content: View) {
        if (Build.VERSION.SDK_INT < 30) return
        window.setDecorFitsSystemWindows(false)
        window.statusBarColor = Color.TRANSPARENT
        window.insetsController?.setSystemBarsAppearance(
            0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
        )
        content.setOnApplyWindowInsetsListener { v, insets ->
            val safe = insets.getInsets(
                WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime()
            )
            v.setPadding(safe.left, 0, safe.right, safe.bottom)
            safeTopPx = ceil((safe.top / resources.displayMetrics.density).toDouble()).toInt()
            publishSafeTop()
            rewardAds?.onInsets(insets.isVisible(WindowInsets.Type.ime()), safe.top)
            WindowInsets.CONSUMED
        }
        content.requestApplyInsets()
    }

    private fun publishSafeTop() {
        if (pageReady) {
            web?.evaluateJavascript("window.stackUpSafeTop&&window.stackUpSafeTop($safeTopPx)", null)
        }
    }

    override fun onPause() {
        rewardAds?.pause()
        super.onPause()
        suspendGame()
        web?.onPause()
    }

    override fun onResume() {
        super.onResume()
        web?.onResume()
        rewardAds?.resume()
    }

    override fun onWindowFocusChanged(focused: Boolean) {
        super.onWindowFocusChanged(focused)
        if (!focused) suspendGame()
        if (focused) rewardAds?.focus() else rewardAds?.blur()
    }

    private fun suspendGame() {
        if (pageReady) {
            web?.evaluateJavascript("window.stackUpSuspend&&window.stackUpSuspend()", null)
        }
    }

    // API 33+ dispatches through the registered OnBackInvokedCallback.
    // This override exists only for API 24–32, where that API is unavailable.
    @SuppressLint("GestureBackNavigation")
    @Suppress("DEPRECATION", "OVERRIDE_DEPRECATION")
    override fun onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) handleGameBack()
    }

    private fun handleGameBack() {
        if (backPending || isFinishing || isDestroyed) return
        val gameWeb = web
        if (gameWeb == null || !pageReady) {
            finish()
            return
        }
        backPending = true
        gameWeb.evaluateJavascript("window.stackUpBack?window.stackUpBack():false") { value ->
            backPending = false
            if (value == "false" && !isFinishing && !isDestroyed) finish()
        }
    }

    override fun onDestroy() {
        rewardAds?.destroy()
        rewardAds = null
        web?.destroy()
        web = null
        super.onDestroy()
    }

    private companion object {
        const val GAME_URL = "file:///android_asset/index.html"
    }
}
