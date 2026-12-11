package com.firstoffer.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import java.util.regex.Pattern;

public class MainActivity extends BridgeActivity {

    /** Codes our server issues for the browser-to-app sign-in hand-off. */
    private static final Pattern HANDOFF_CODE = Pattern.compile("^h1\\.[A-Za-z0-9_-]{40,2900}$");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OpenOutsidePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /**
     * firstoffer://auth?code=... comes back from the browser after Google
     * sign-in (also on a cold start: BridgeActivity passes the launch intent
     * here). Load the finish page on the live site; that page proves it
     * started the sign-in before it gets a session.
     */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent == null || bridge == null) return;
        Uri data = intent.getData();
        if (data == null || !"firstoffer".equals(data.getScheme()) || !"auth".equals(data.getHost())) return;
        String code = data.getQueryParameter("code");
        // Handle each link once, even if the activity is recreated.
        setIntent(new Intent(Intent.ACTION_MAIN));
        if (code == null || !HANDOFF_CODE.matcher(code).matches()) return;
        Uri server = Uri.parse(bridge.getServerUrl());
        if (!"https".equals(server.getScheme()) || server.getHost() == null) return;
        String target = new Uri.Builder()
            .scheme("https")
            .encodedAuthority(server.getEncodedAuthority())
            .path("/login/finish")
            .appendQueryParameter("code", code)
            .build()
            .toString();
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
    }
}
