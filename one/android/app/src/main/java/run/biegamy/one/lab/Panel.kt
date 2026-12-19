package run.biegamy.one.lab

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.*
import android.widget.Button
import android.widget.FrameLayout
import java.io.ByteArrayInputStream

class Panel : Activity() {
    private val adres = "http://127.0.0.1:8191/"
    private lateinit var okno: WebView
    private lateinit var ponow: Button

    private fun lokalny(uri: Uri): Boolean =
        uri.scheme == "http" && uri.encodedAuthority == "127.0.0.1:8191"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(stan: Bundle?) {
        super.onCreate(stan)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        val ekran = FrameLayout(this)
        ekran.fitsSystemWindows = true
        ekran.setBackgroundColor(Color.rgb(7, 7, 10))
        okno = WebView(this)
        okno.setBackgroundColor(Color.rgb(7, 7, 10))
        okno.isSaveEnabled = false
        okno.settings.apply {
            javaScriptEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            domStorageEnabled = false
            cacheMode = WebSettings.LOAD_NO_CACHE
            setGeolocationEnabled(false)
            javaScriptCanOpenWindowsAutomatically = false
        }
        CookieManager.getInstance().setAcceptCookie(false)
        WebView.setWebContentsDebuggingEnabled(false)
        ponow = Button(this).apply {
            text = "Brak lokalnego połączenia z One. Spróbuj ponownie"
            visibility = View.GONE
            setOnClickListener { otworz() }
        }
        okno.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) = request.deny()
        }
        okno.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, r: WebResourceRequest) =
                !lokalny(r.url) || (r.isForMainFrame && r.url.toString() != adres)

            override fun shouldInterceptRequest(view: WebView, r: WebResourceRequest): WebResourceResponse? {
                if (lokalny(r.url) && (r.method == "GET" || (r.method == "POST" && r.url.path == "/v1"))) return null
                return WebResourceResponse("text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(byteArrayOf()))
            }

            override fun onReceivedError(view: WebView, r: WebResourceRequest, e: WebResourceError) {
                if (r.isForMainFrame) blad()
            }

            override fun onReceivedHttpError(view: WebView, r: WebResourceRequest, e: WebResourceResponse) {
                if (r.isForMainFrame) blad()
            }
        }
        ekran.addView(okno, -1, -1)
        ekran.addView(ponow, FrameLayout.LayoutParams(-1, -2, android.view.Gravity.CENTER))
        setContentView(ekran)
        otworz()
    }

    private fun otworz() {
        ponow.visibility = View.GONE
        okno.visibility = View.VISIBLE
        okno.loadUrl(adres)
    }

    private fun blad() {
        okno.visibility = View.GONE
        ponow.visibility = View.VISIBLE
    }

    override fun onPause() {
        okno.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        okno.onResume()
    }

    override fun onDestroy() {
        okno.stopLoading()
        (okno.parent as? FrameLayout)?.removeView(okno)
        okno.destroy()
        super.onDestroy()
    }
}
