//! Starting the system's own programs (git, ffmpeg).

use std::ffi::{OsStr, OsString};
use std::path::Path;
use std::process::Command;

/// A command for a system program. The AppImage puts its bundled libraries first in
/// LD_LIBRARY_PATH; a newer system's git or ffmpeg crashes on them, so they are left out.
pub fn command(program: &str) -> Command {
    let mut c = Command::new(program);
    if let (Some(appdir), Some(libs)) = (
        std::env::var_os("APPDIR"),
        std::env::var_os("LD_LIBRARY_PATH"),
    ) {
        match without_bundled(&libs, Path::new(&appdir)) {
            Some(rest) => c.env("LD_LIBRARY_PATH", rest),
            None => c.env_remove("LD_LIBRARY_PATH"),
        };
    }
    c
}

/// `libs` minus the entries inside `appdir`; None when nothing is left.
fn without_bundled(libs: &OsStr, appdir: &Path) -> Option<OsString> {
    let rest: Vec<_> = std::env::split_paths(libs)
        .filter(|p| !p.as_os_str().is_empty() && !p.starts_with(appdir))
        .collect();
    if rest.is_empty() {
        return None;
    }
    std::env::join_paths(rest).ok()
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;

    #[test]
    fn bundled_libraries_are_left_out() {
        let app = Path::new("/tmp/.mount_Indigo");
        let f = |s: &str| without_bundled(OsStr::new(s), app);
        assert_eq!(
            f("/tmp/.mount_Indigo/usr/lib/:/tmp/.mount_Indigo/lib64/:"),
            None
        );
        assert_eq!(
            f("/tmp/.mount_Indigo/usr/lib/:/opt/cuda/lib:"),
            Some("/opt/cuda/lib".into())
        );
    }
}
