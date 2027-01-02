// (c) 2026 Mohamed Reda Morsy
package io.github.deko55555.ironwall;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // The screen stays on while someone is working out.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // The back button first closes what is open inside the app, then leaves it.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.IWBack && window.IWBack())", handled -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
    }

    // A "move my progress" link from the web page. Capacitor's BridgeActivity also calls this on a cold start.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri link = intent == null ? null : intent.getData();
        if (link == null || !"ironwall".equals(link.getScheme()) || !"import".equals(link.getHost())) return;
        intent.setData(null); // handle each link once
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String code = link.getQueryParameter("d");
        // Only the characters of a progress code, so it is safe inside the script below.
        if (code == null || code.length() > 1500000 || !code.matches("IW1\\.[A-Za-z0-9_-]+")) return;
        WebView web = getBridge().getWebView();
        web.post(() -> deliver(web, code, 40));
    }

    // Waits for the page to be ready; the page asks the person before it changes anything.
    private void deliver(WebView web, String code, int tries) {
        String script = "window.IWImport ? (window.IWImport('" + code + "'), true) : false";
        web.evaluateJavascript(script, done -> {
            if (!"true".equals(done) && tries > 0) web.postDelayed(() -> deliver(web, code, tries - 1), 300);
        });
    }
}
