fn main() {
    // Rebuild when the site address changes, since it is baked into the app.
    println!("cargo:rerun-if-env-changed=FIRSTOFFER_URL");
    tauri_build::build()
}
