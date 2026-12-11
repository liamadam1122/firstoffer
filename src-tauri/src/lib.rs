//! firstoffer desktop: a native window around the live site.
//!
//! The site address is baked in at build time from FIRSTOFFER_URL, so the app
//! always shows the latest version of firstoffer without reinstalling.
//!
//! Links: on firstoffer pages, a small script sends links to other sites (job
//! postings) and anything that would open a new window to the system browser,
//! and mailto: application emails to the mail app. Every other web navigation,
//! including Stripe checkout and its 3-D Secure frames, stays in the window.
//!
//! Sign in with Google: Google refuses to sign in inside app windows, so the
//! page opens the sign-in in the system browser, which finishes with a
//! firstoffer://auth?code=... link. The OS hands that link to this app, and we
//! load /login/finish?code=... in the window. The page then proves (with a
//! secret only this window holds) that it started the sign-in.

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_opener::OpenerExt;
use url::Url;

const SITE: &str = env!(
    "FIRSTOFFER_URL",
    "Set FIRSTOFFER_URL to the live site, e.g. https://firstoffer.example"
);

/// Made-up scheme the page script uses to ask for "open this outside the app".
const OPEN_OUTSIDE: &str = "firstoffer-open";

enum Nav {
    /// Load it in the window.
    Allow,
    /// Cancel it and hand this address to the system (browser, mail app).
    Outside(String),
    /// Cancel it.
    Block,
}

fn decide(target: &Url) -> Nav {
    match target.scheme() {
        "https" | "http" | "about" | "data" | "blob" | "tauri" | "asset" => Nav::Allow,
        OPEN_OUTSIDE => {
            let raw = target.as_str()[OPEN_OUTSIDE.len() + 1..].to_string();
            let decoded = percent_decode(&raw);
            match Url::parse(&decoded) {
                Ok(inner) if matches!(inner.scheme(), "https" | "http" | "mailto") => {
                    Nav::Outside(inner.to_string())
                }
                _ => Nav::Block,
            }
        }
        "mailto" | "tel" | "sms" => Nav::Outside(target.to_string()),
        _ => Nav::Block,
    }
}

/// Our own link scheme, registered with the OS.
const APP_SCHEME: &str = "firstoffer";

/// firstoffer://auth?code=h1.xxx -> <site>/login/finish?code=h1.xxx. Anything else is ignored.
fn auth_target(site: &Url, link: &Url) -> Option<Url> {
    if link.scheme() != APP_SCHEME || link.host_str() != Some("auth") {
        return None;
    }
    let code = link
        .query_pairs()
        .find(|(k, _)| k == "code")
        .map(|(_, v)| v.into_owned())?;
    let ok = code.starts_with("h1.")
        && code.len() <= 3000
        && code
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_' || b == b'.');
    if !ok {
        return None;
    }
    let mut target = site.join("login/finish").ok()?;
    target.query_pairs_mut().append_pair("code", &code);
    Some(target)
}

/// Bring the window forward, and load the sign-in finish page if a link came in.
fn handle_links(app: &AppHandle, site: &Url, links: &[Url]) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    if let Some(target) = links.iter().find_map(|link| auth_target(site, link)) {
        let _ = window.navigate(target);
    }
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

fn percent_decode(input: &str) -> String {
    url::form_urlencoded::parse(format!("u={}", input.replace('+', "%2B")).as_bytes())
        .next()
        .map(|(_, value)| value.into_owned())
        .unwrap_or_default()
}

/// Runs before the page's own scripts, on firstoffer pages only.
fn init_script(site: &Url, version: &str) -> String {
    format!(
        r#"(function () {{
  if (location.hostname !== {host:?}) return;
  window.__FIRSTOFFER_APP__ = "desktop";
  window.__FIRSTOFFER_APP_VERSION__ = {version:?};
  window.__FIRSTOFFER_APP_LOGIN__ = 1;
  function outside(href) {{
    location.href = "{scheme}:" + encodeURIComponent(href);
  }}
  function route(href, newWindow) {{
    var url;
    try {{ url = new URL(String(href), location.href); }} catch (e) {{ return false; }}
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.origin !== location.origin) {{ outside(url.href); return true; }}
    if (newWindow) {{ location.href = url.href; return true; }}
    return false;
  }}
  document.addEventListener("click", function (event) {{
    if (event.defaultPrevented || event.button !== 0) return;
    var link = event.target && event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    if (route(link.href, link.target === "_blank")) event.preventDefault();
  }}, true);
  var open = window.open;
  window.open = function (target) {{
    if (target && route(target, true)) return null;
    return open.apply(window, arguments);
  }};
}})();"#,
        host = site.host_str().unwrap_or_default(),
        version = version,
        scheme = OPEN_OUTSIDE,
    )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let site = Url::parse(SITE).expect("FIRSTOFFER_URL must be a full https:// address");

    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default();

    // Must be the first plugin: a second launch (how Windows and Linux deliver
    // firstoffer:// links) passes its link here and quits.
    #[cfg(any(target_os = "windows", target_os = "linux"))]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }));
    }

    builder
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            let handle = app.handle().clone();
            let home = site.clone();
            let version = app.package_info().version.to_string();

            // Opened by a sign-in link while closed (Windows/Linux): start on it.
            let start = app
                .deep_link()
                .get_current()
                .ok()
                .flatten()
                .and_then(|links| links.iter().find_map(|link| auth_target(&home, link)))
                .unwrap_or_else(|| home.join("stack").unwrap_or_else(|_| home.clone()));

            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(start))
                .title("firstoffer")
                .inner_size(1180.0, 860.0)
                .min_inner_size(380.0, 620.0)
                .center()
                .initialization_script(init_script(&home, &version))
                .on_navigation(move |target| match decide(target) {
                    Nav::Allow => true,
                    Nav::Outside(address) => {
                        let _ = handle.opener().open_url(address, None::<&str>);
                        false
                    }
                    Nav::Block => false,
                })
                .build()?;

            // AppImage and portable copies aren't registered by an installer.
            #[cfg(any(target_os = "windows", target_os = "linux"))]
            {
                let _ = app.deep_link().register_all();
            }

            let links_handle = app.handle().clone();
            let links_site = home.clone();
            app.deep_link().on_open_url(move |event| {
                handle_links(&links_handle, &links_site, &event.urls());
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("firstoffer failed to start");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn nav(u: &str) -> Nav {
        decide(&Url::parse(u).unwrap())
    }

    #[test]
    fn web_pages_and_checkout_stay_in_app() {
        assert!(matches!(nav("https://firstoffer.example/stack"), Nav::Allow));
        assert!(matches!(nav("https://checkout.stripe.com/c/pay/cs_test"), Nav::Allow));
        assert!(matches!(nav("https://acs.somebank.example/3ds"), Nav::Allow));
        assert!(matches!(nav("about:blank"), Nav::Allow));
    }

    #[test]
    fn mail_and_marked_links_go_outside() {
        match nav("mailto:jobs@cafe.example?subject=Hi%20there") {
            Nav::Outside(a) => assert!(a.starts_with("mailto:jobs@cafe.example")),
            _ => panic!("mailto should open the mail app"),
        }
        let job = "https://www.indeed.com/viewjob?jk=1&from=a+b";
        let marked = format!("firstoffer-open:{}", urlencode(job));
        match nav(&marked) {
            Nav::Outside(a) => assert_eq!(a, job),
            _ => panic!("marked link should open in the browser"),
        }
        assert!(matches!(nav("firstoffer-open:javascript%3Aalert(1)"), Nav::Block));
        assert!(matches!(nav("file:///etc/passwd"), Nav::Block));
    }

    #[test]
    fn sign_in_links_open_the_finish_page_only() {
        let site = Url::parse("https://firstoffer.example/").unwrap();
        let link = |u: &str| auth_target(&site, &Url::parse(u).unwrap());
        let code = format!("h1.{}", "Ab-_9".repeat(12));
        let got = link(&format!("firstoffer://auth?code={code}")).expect("valid link");
        assert_eq!(got.as_str(), format!("https://firstoffer.example/login/finish?code={code}"));
        assert!(got.host_str() == Some("firstoffer.example"));
        // Wrong host, wrong scheme, junk codes: ignored.
        assert!(link(&format!("firstoffer://evil?code={code}")).is_none());
        assert!(link(&format!("https://auth?code={code}")).is_none());
        assert!(link("firstoffer://auth?code=javascript:alert(1)").is_none());
        assert!(link("firstoffer://auth?code=h1.%22%3E%3Cscript%3E").is_none());
        assert!(link("firstoffer://auth").is_none());
        assert!(link(&format!("firstoffer://auth?code=h1.{}", "a".repeat(4000))).is_none());
    }

    fn urlencode(s: &str) -> String {
        // Same as JS encodeURIComponent for the characters used above.
        s.bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')' => (b as char).to_string(),
                _ => format!("%{:02X}", b),
            })
            .collect()
    }
}
