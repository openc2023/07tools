// LineArt.exe — the online LineArt page in its own WebView2 window.
//  - always the latest page from tools.07s.link (update the site, every exe updates)
//  - CORS is switched off inside this window only, so the page calls Seedream / FLUX / Gemini
//    directly: no relay, students' images don't go through the teacher's network
//  - the window only shows the LineArt site; any other link opens in the normal browser
//  - the page notices window.LINEART_EXE and protects the API keys with the student's own password
//  - data (settings, encrypted keys) lives next to the exe in _assets\webview2
//  - args: --url <address> (testing)  --data <folder>
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoop};
use tao::window::WindowBuilder;
use wry::{WebContext, WebViewBuilder};

const HOME: &str = "https://tools.07s.link/lineart/";
const SITES: &[&str] = &["tools.07s.link", "openc2023.github.io"];

const INIT_JS: &str = r#"
(function(){
  var h = location.hostname, ok = ["tools.07s.link","openc2023.github.io"].indexOf(h) >= 0 || location.protocol === "file:";
  if (ok) window.LINEART_EXE = { version: "1.0" };
})();
"#;

fn arg(args: &[String], name: &str) -> Option<String> {
    args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned()
}

fn host_of(url: &str) -> Option<String> {
    let rest = url.split_once("://")?.1;
    let host = rest.split(|c| c == '/' || c == '?' || c == '#').next()?;
    let host = host.rsplit_once('@').map(|x| x.1).unwrap_or(host);
    Some(host.split(':').next()?.to_ascii_lowercase())
}

/// may this URL load inside the window?
fn inside(url: &str, test_url: bool) -> bool {
    if url.starts_with("about:") || url.starts_with("data:") || url.starts_with("blob:") {
        return true;
    }
    if test_url && url.starts_with("file:") {
        return true;
    }
    url.starts_with("https://") && host_of(url).map_or(false, |h| SITES.contains(&h.as_str()))
}

/// http(s) links leave the app and open in the normal browser
fn open_outside(url: &str) {
    if url.starts_with("https://") || url.starts_with("http://") {
        let _ = std::process::Command::new("explorer").arg(url).spawn();
    }
}

fn message_box(text: &str) {
    #[cfg(windows)]
    unsafe {
        use windows_sys::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONWARNING, MB_OK};
        let w = |s: &str| s.encode_utf16().chain(std::iter::once(0)).collect::<Vec<u16>>();
        let (t, m) = (w("LineArt"), w(text));
        MessageBoxW(std::ptr::null_mut(), m.as_ptr(), t.as_ptr(), MB_OK | MB_ICONWARNING);
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let test_url = arg(&args, "--url");
    let url = test_url.clone().unwrap_or_else(|| HOME.into());
    let testing = test_url.is_some();
    let data = arg(&args, "--data").map(PathBuf::from).unwrap_or_else(|| {
        let exe = std::env::current_exe().unwrap_or_else(|_| PathBuf::from("."));
        exe.parent().map(|p| p.to_path_buf()).unwrap_or_default().join("_assets").join("webview2")
    });

    let event_loop = EventLoop::new();
    let window = match WindowBuilder::new()
        .with_title("LineArt")
        .with_inner_size(tao::dpi::LogicalSize::new(1400.0, 900.0))
        .with_maximized(true)
        .build(&event_loop)
    {
        Ok(w) => w,
        Err(e) => {
            message_box(&format!("窗口打不开：{e}"));
            return;
        }
    };

    let _ = std::fs::create_dir_all(&data);
    let mut ctx = WebContext::new(Some(data));
    let builder = WebViewBuilder::with_web_context(&mut ctx)
        .with_url(&url)
        .with_initialization_script(INIT_JS)
        .with_navigation_handler(move |u: String| {
            if inside(&u, testing) {
                true
            } else {
                open_outside(&u);
                false
            }
        })
        .with_new_window_req_handler(|u: String| {
            open_outside(&u);
            false
        });
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows;
        // CORS off for this window only: the page talks to the AI APIs directly
        builder.with_additional_browser_args(
            "--disable-web-security --disable-site-isolation-trials \
             --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection",
        )
    };
    let webview = match builder.build(&window) {
        Ok(w) => w,
        Err(e) => {
            message_box(&format!(
                "WebView2 打不开：{e}\n\n这台电脑可能没装 Microsoft Edge WebView2 Runtime（Win11 自带；Win10 请到微软官网下载安装）。"
            ));
            return;
        }
    };
    fit(&webview, &window);
    let _ = webview.focus();

    event_loop.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        let _keep = &webview;
        match event {
            Event::WindowEvent { event: WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. }, .. } => {
                fit(&webview, &window);
            }
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => *flow = ControlFlow::Exit,
            _ => {}
        }
    });
}

/// the page fills the whole window (physical pixels, no gap at high DPI)
fn fit(webview: &wry::WebView, window: &tao::window::Window) {
    let sz = window.inner_size();
    let _ = webview.set_bounds(wry::Rect {
        position: wry::dpi::PhysicalPosition::new(0, 0).into(),
        size: wry::dpi::PhysicalSize::new(sz.width, sz.height).into(),
    });
}
