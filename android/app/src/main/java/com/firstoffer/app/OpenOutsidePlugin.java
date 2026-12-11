package com.firstoffer.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The page asks for "open this in the real browser" with a
 * firstoffer-open:<encoded https url> link, the same convention as the desktop
 * app. Used for Google sign-in, which Google blocks inside app windows.
 */
@CapacitorPlugin(name = "OpenOutside")
public class OpenOutsidePlugin extends Plugin {

    static final String SCHEME = "firstoffer-open";

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null || !SCHEME.equals(url.getScheme())) {
            return null;
        }
        Uri inner = Uri.parse(Uri.decode(url.getEncodedSchemeSpecificPart()));
        String scheme = inner.getScheme();
        if ("https".equals(scheme) || "http".equals(scheme)) {
            try {
                Intent open = new Intent(Intent.ACTION_VIEW, inner);
                open.addCategory(Intent.CATEGORY_BROWSABLE);
                open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(open);
            } catch (ActivityNotFoundException ignored) {
                // No browser installed: nothing sensible to do.
            }
        }
        // Never load the made-up scheme itself.
        return true;
    }
}
