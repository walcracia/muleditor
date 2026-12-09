use std::{
    io::Read,
    path::{Component, Path, PathBuf},
    sync::{Arc, Mutex},
    time::{SystemTime, UNIX_EPOCH},
};

use base64::Engine;
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

const MAX_FOLDER_FILES: usize = 1000;
const MAX_TEXT_FILE_BYTES: u64 = 5 * 1024 * 1024;
const MAX_MARKDOWN_IMAGE_BYTES: u64 = 10 * 1024 * 1024;

#[derive(Clone, Debug, PartialEq, serde::Serialize)]
struct DesktopOpenRequest {
    id: u64,
    paths: Vec<String>,
}

#[derive(Default)]
struct DesktopOpenQueue {
    next_id: u64,
    requests: Vec<DesktopOpenRequest>,
}

#[derive(Clone, Default)]
struct PendingOpenRequests(Arc<Mutex<DesktopOpenQueue>>);

impl PendingOpenRequests {
    fn enqueue(&self, paths: Vec<String>) -> bool {
        if paths.is_empty() {
            return false;
        }
        let mut queue = self.0.lock().unwrap_or_else(|error| error.into_inner());
        queue.next_id += 1;
        let id = queue.next_id;
        queue.requests.push(DesktopOpenRequest { id, paths });
        true
    }

    fn pending(&self) -> Vec<DesktopOpenRequest> {
        self.0
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .requests
            .clone()
    }

    fn acknowledge(&self, ids: &[u64]) {
        self.0
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .requests
            .retain(|request| !ids.contains(&request.id));
    }
}

#[tauri::command]
fn pending_open_requests(queue: tauri::State<'_, PendingOpenRequests>) -> Vec<DesktopOpenRequest> {
    queue.pending()
}

#[tauri::command]
fn acknowledge_open_requests(queue: tauri::State<'_, PendingOpenRequests>, ids: Vec<u64>) {
    queue.acknowledge(&ids);
}

fn desktop_open_paths(args: Vec<String>, cwd: &Path) -> Vec<String> {
    args.into_iter()
        .skip(1) // The plugin forwards argv[0] as well as document arguments.
        .filter(|argument| !argument.is_empty() && argument != "--")
        .filter_map(|argument| {
            let path = cwd.join(argument);
            if !path.is_dir() && !is_supported_document(&path) {
                return None;
            }
            let path = resolve_desktop_path(&path, cwd);
            Some(path.to_string_lossy().into_owned())
        })
        .collect()
}

fn resolve_desktop_path(path: &Path, cwd: &Path) -> PathBuf {
    let path = cwd.join(path);
    // Initial and forwarded launches must agree on the identity of relative paths and aliases.
    // Preserve missing paths for the normal file reader to handle after startup.
    path.canonicalize().unwrap_or_else(|_| normalize_path(&path))
}

fn normalize_path(path: &Path) -> PathBuf {
    let mut normalized = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => {
                if matches!(normalized.components().next_back(), Some(Component::Normal(_))) {
                    normalized.pop();
                } else if !normalized.has_root() {
                    normalized.push(component.as_os_str());
                }
            }
            _ => normalized.push(component.as_os_str()),
        }
    }
    normalized
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct OpenedTextFile {
    name: String,
    path: String,
    relative_path: String,
    workspace_root: String,
    content: String,
}

#[derive(Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
enum LocalReferenceErrorKind {
    Missing,
    Unavailable,
    Unsupported,
    Invalid,
    TooLarge,
}

#[derive(Debug, serde::Serialize)]
struct LocalReferenceError {
    kind: LocalReferenceErrorKind,
    message: String,
}

impl LocalReferenceError {
    fn new(kind: LocalReferenceErrorKind, message: impl Into<String>) -> Self {
        Self { kind, message: message.into() }
    }

    fn io(path: &Path, error: std::io::Error) -> Self {
        let kind = if error.kind() == std::io::ErrorKind::NotFound {
            LocalReferenceErrorKind::Missing
        } else {
            LocalReferenceErrorKind::Unavailable
        };
        Self::new(kind, format!("Cannot read local reference {}: {error}", path.display()))
    }
}

#[tauri::command]
fn open_local_reference(source_path: String, target: String) -> Result<OpenedTextFile, LocalReferenceError> {
    let path = local_reference_path(Path::new(&source_path), &target)?;
    let path = path.canonicalize().map_err(|error| LocalReferenceError::io(&path, error))?;
    let metadata = std::fs::metadata(&path).map_err(|error| LocalReferenceError::io(&path, error))?;
    if !metadata.is_file() {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Unsupported,
            "Local references must point to a regular document file, not a folder"));
    }
    if !is_supported_document(&path) {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Unsupported,
            "Unsupported local document type (Markdown, HTML, XML, YAML, JSON and SPDX are allowed)"));
    }

    let file = std::fs::File::open(&path).map_err(|error| LocalReferenceError::io(&path, error))?;
    let metadata = file.metadata().map_err(|error| LocalReferenceError::io(&path, error))?;
    if !metadata.is_file() {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Unsupported,
            "Local references must point to a regular document file"));
    }
    if metadata.len() > MAX_TEXT_FILE_BYTES {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::TooLarge,
            "Local reference exceeds the 5 MiB document limit"));
    }
    let mut bytes = Vec::with_capacity(metadata.len() as usize);
    file.take(MAX_TEXT_FILE_BYTES + 1).read_to_end(&mut bytes)
        .map_err(|error| LocalReferenceError::io(&path, error))?;
    if bytes.len() as u64 > MAX_TEXT_FILE_BYTES {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::TooLarge,
            "Local reference exceeds the 5 MiB document limit"));
    }
    let content = String::from_utf8(bytes).map_err(|_| LocalReferenceError::new(
        LocalReferenceErrorKind::Invalid, "Local document content is not valid UTF-8"))?;
    let parent = path.parent().ok_or_else(|| LocalReferenceError::new(
        LocalReferenceErrorKind::Invalid, "Local document has no parent folder"))?;
    let name = path.file_name().unwrap_or_default().to_string_lossy().into_owned();
    Ok(OpenedTextFile {
        relative_path: name.clone(),
        name,
        path: path.to_string_lossy().into_owned(),
        workspace_root: parent.to_string_lossy().into_owned(),
        content,
    })
}

fn local_reference_path(source: &Path, target: &str) -> Result<PathBuf, LocalReferenceError> {
    if !source.is_absolute() || source.as_os_str().is_empty() {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Invalid,
            "The source document needs an absolute saved path to resolve a local reference"));
    }
    let parent = source.parent().ok_or_else(|| LocalReferenceError::new(
        LocalReferenceErrorKind::Invalid, "The source document has no parent folder"))?;
    // Split URL decorations before decoding: an encoded %23 belongs to the filename.
    let target = normalize_reference_prefix(target.trim());
    let encoded = target.split(['?', '#']).next().unwrap_or("");
    if encoded.is_empty() {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Invalid,
            "The reference does not contain a local document path"));
    }
    let decoded = percent_encoding::percent_decode_str(encoded).decode_utf8().map_err(|_| {
        LocalReferenceError::new(LocalReferenceErrorKind::Invalid,
            "The local reference path is not valid UTF-8")
    })?;
    let decoded = normalize_reference_prefix(&decoded);
    if decoded.contains('\0') {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Invalid,
            "The local reference path contains an invalid NUL character"));
    }
    let path_without_drive = if is_windows_drive_absolute(&decoded) { &decoded[2..] } else { decoded.as_ref() };
    let device_path = decoded.starts_with("\\\\.\\") || decoded.starts_with("\\\\?\\");
    if path_without_drive.contains(':') || decoded.starts_with("//") || device_path
        || (!cfg!(windows) && decoded.starts_with("\\\\")) {
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Unsupported,
            "Only native filesystem document paths are supported; URLs and device paths are not allowed"));
    }
    let path = normalize_path(&parent.join(decoded.as_ref()));
    if !is_supported_document(&path) {
        let message = if path.is_dir() {
            "Local references must point to a document file, not a folder"
        } else {
            "Unsupported local document type (Markdown, HTML, XML, YAML, JSON and SPDX are allowed)"
        };
        return Err(LocalReferenceError::new(LocalReferenceErrorKind::Unsupported, message));
    }
    Ok(path)
}

fn is_windows_drive_absolute(path: &str) -> bool {
    let bytes = path.as_bytes();
    cfg!(windows) && bytes.len() >= 3 && bytes[0].is_ascii_alphabetic()
        && bytes[1] == b':' && matches!(bytes[2], b'/' | b'\\')
}

fn normalize_reference_prefix(path: &str) -> std::borrow::Cow<'_, str> {
    if cfg!(windows) && path.get(..8).is_some_and(|prefix| prefix.eq_ignore_ascii_case("\\\\?\\UNC\\")) {
        return std::borrow::Cow::Owned(format!("\\\\{}", &path[8..]));
    }
    std::borrow::Cow::Borrowed(path.strip_prefix("\\\\?\\")
        .filter(|path| is_windows_drive_absolute(path)).unwrap_or(path))
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|error| format!("Failed to read {path}: {error}"))
}

#[tauri::command]
fn write_text_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|error| format!("Failed to write {path}: {error}"))
}

#[tauri::command]
fn read_markdown_image(source_path: String, image_path: String) -> Result<String, String> {
    let source = Path::new(&source_path);
    if !source.is_absolute() {
        return Err("Markdown source path must be absolute to resolve a local image".to_string());
    }
    let parent = source
        .parent()
        .ok_or_else(|| "Markdown source has no parent folder".to_string())?;
    let raw = image_path.trim().replace('\\', "/");
    let url_path = raw.split(['?', '#']).next().unwrap_or("");
    if url_path.is_empty() || !is_relative_image_path(url_path) {
        return Err("Markdown images must use a relative local path, not a URL or absolute path".to_string());
    }

    let mut supported_type = false;
    // Prefer URL semantics; a literal '#' filename is tried if that path is absent.
    for encoded_path in [url_path, raw.as_str()] {
        let decoded = percent_encoding::percent_decode_str(encoded_path)
            .decode_utf8()
            .map_err(|_| "Markdown image path is not valid UTF-8".to_string())?;
        let decoded = decoded.replace('\\', "/");
        if !is_relative_image_path(&decoded) {
            return Err("Markdown image path must remain relative after URL decoding".to_string());
        }
        let relative = Path::new(&decoded);
        let Some(mime) = markdown_image_mime(relative) else {
            continue;
        };
        supported_type = true;
        let path = parent.join(relative);
        let file = match std::fs::File::open(&path) {
            Ok(file) => file,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => continue,
            Err(error) => return Err(format!("Cannot read Markdown image {}: {error}", path.display())),
        };
        let metadata = file
            .metadata()
            .map_err(|error| format!("Cannot inspect Markdown image {}: {error}", path.display()))?;
        if !metadata.is_file() {
            return Err(format!("Markdown image is not a regular file: {}", path.display()));
        }
        if metadata.len() > MAX_MARKDOWN_IMAGE_BYTES {
            return Err("Markdown image exceeds the 10 MiB limit".to_string());
        }
        let mut bytes = Vec::with_capacity(metadata.len() as usize);
        file.take(MAX_MARKDOWN_IMAGE_BYTES + 1)
            .read_to_end(&mut bytes)
            .map_err(|error| format!("Cannot read Markdown image {}: {error}", path.display()))?;
        if bytes.len() as u64 > MAX_MARKDOWN_IMAGE_BYTES {
            return Err("Markdown image exceeds the 10 MiB limit".to_string());
        }
        if !is_markdown_image_content(&bytes, mime) {
            return Err(format!("Unsupported or invalid Markdown image content: {}", path.display()));
        }
        // SVG is returned only for use in an <img> data URI, never as inline DOM.
        return Ok(format!(
            "data:{mime};base64,{}",
            base64::engine::general_purpose::STANDARD.encode(bytes)
        ));
    }
    if !supported_type {
        return Err("Unsupported Markdown image type (PNG, JPEG, GIF, WebP, BMP, ICO and SVG are allowed)".to_string());
    }
    Err(format!(
        "Markdown image was not found relative to {}: {image_path}",
        parent.display()
    ))
}

fn is_relative_image_path(path: &str) -> bool {
    !path.starts_with(['/', '\\'])
        && !path.contains(':')
        && !path.contains('\0')
        && !Path::new(path).has_root()
}

fn markdown_image_mime(path: &Path) -> Option<&'static str> {
    match path.extension()?.to_str()?.to_ascii_lowercase().as_str() {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "gif" => Some("image/gif"),
        "webp" => Some("image/webp"),
        "bmp" => Some("image/bmp"),
        "ico" => Some("image/x-icon"),
        "svg" => Some("image/svg+xml"),
        _ => None,
    }
}

fn is_markdown_image_content(bytes: &[u8], mime: &str) -> bool {
    match mime {
        "image/png" => bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
        "image/jpeg" => bytes.starts_with(&[0xff, 0xd8, 0xff]),
        "image/gif" => bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a"),
        "image/webp" => bytes.starts_with(b"RIFF") && bytes.get(8..12) == Some(b"WEBP"),
        "image/bmp" => bytes.starts_with(b"BM"),
        "image/x-icon" => bytes.starts_with(&[0, 0, 1, 0]),
        "image/svg+xml" => {
            let Ok(text) = std::str::from_utf8(bytes) else {
                return false;
            };
            let mut root = text.trim_start_matches('\u{feff}').trim_start();
            loop {
                let delimiter = if root.starts_with("<?xml") {
                    "?>"
                } else if root.starts_with("<!--") {
                    "-->"
                } else {
                    break;
                };
                let Some(end) = root.find(delimiter) else {
                    return false;
                };
                root = root[end + delimiter.len()..].trim_start();
            }
            root.strip_prefix("<svg")
                .and_then(|tail| tail.chars().next())
                .is_some_and(|character| {
                    character.is_whitespace() || character == '>' || character == '/'
                })
        }
        _ => false,
    }
}

#[tauri::command]
fn read_text_folder(path: String) -> Result<Vec<OpenedTextFile>, String> {
    let root = PathBuf::from(&path);
    if !root.is_dir() {
        return Err(format!("{path} is not a folder"));
    }

    let mut files = Vec::new();
    collect_text_files(&root, &root, &mut files)?;
    files.sort_by(|left, right| left.relative_path.cmp(&right.relative_path));
    Ok(files)
}

#[tauri::command]
fn read_startup_files() -> Result<Vec<OpenedTextFile>, String> {
    let cwd = std::env::current_dir()
        .map_err(|error| format!("Failed to resolve startup working directory: {error}"))?;
    read_startup_paths(std::env::args_os().skip(1).map(|path| {
        resolve_desktop_path(Path::new(&path), &cwd)
    }))
}

#[tauri::command]
fn read_dropped_paths(paths: Vec<String>) -> Result<Vec<OpenedTextFile>, String> {
    read_startup_paths(paths.into_iter().map(PathBuf::from))
}

#[tauri::command]
async fn open_html_preview_window(
    app: tauri::AppHandle,
    title: String,
    content: String,
    source_path: Option<String>,
) -> Result<(), String> {
    let preview_dir = std::env::temp_dir().join("muleditor-html-preview");
    std::fs::create_dir_all(&preview_dir)
        .map_err(|error| format!("Failed to prepare HTML preview folder: {error}"))?;

    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|error| format!("Failed to read system time: {error}"))?
        .as_nanos();
    let preview_name = safe_preview_file_name(&title);
    let preview_path = preview_dir.join(format!("{preview_name}-{timestamp}.html"));
    let preview_content = html_preview_content(&content, source_path.as_deref());

    std::fs::write(&preview_path, preview_content)
        .map_err(|error| format!("Failed to write HTML preview: {error}"))?;

    let preview_url = url::Url::from_file_path(&preview_path).map_err(|_| {
        format!(
            "Failed to create preview URL for {}",
            preview_path.display()
        )
    })?;
    let label = format!("html-preview-{timestamp}");

    WebviewWindowBuilder::new(&app, label, WebviewUrl::CustomProtocol(preview_url))
        .title(format!("哞-编辑器 Preview - {title}"))
        .inner_size(1100.0, 760.0)
        .resizable(true)
        .center()
        .build()
        .map_err(|error| format!("Failed to open HTML preview window: {error}"))?;

    Ok(())
}

fn read_startup_paths<I>(paths: I) -> Result<Vec<OpenedTextFile>, String>
where
    I: IntoIterator<Item = PathBuf>,
{
    let mut files = Vec::new();

    for path in paths {
        if files.len() >= MAX_FOLDER_FILES || !path.exists() {
            continue;
        }

        let metadata = std::fs::metadata(&path)
            .map_err(|error| format!("Failed to inspect {}: {error}", path.display()))?;

        if metadata.is_dir() {
            collect_text_files(&path, &path, &mut files)?;
            continue;
        }

        if !metadata.is_file()
            || metadata.len() > MAX_TEXT_FILE_BYTES
            || !is_supported_document(&path)
        {
            continue;
        }

        let workspace_root = path.parent().unwrap_or_else(|| Path::new(""));
        files.push(read_opened_text_file(&path, workspace_root)?);
    }

    files.sort_by(|left, right| left.relative_path.cmp(&right.relative_path));
    Ok(files)
}

fn collect_text_files(
    root: &Path,
    current: &Path,
    files: &mut Vec<OpenedTextFile>,
) -> Result<(), String> {
    if files.len() >= MAX_FOLDER_FILES {
        return Ok(());
    }

    let entries = std::fs::read_dir(current)
        .map_err(|error| format!("Failed to read folder {}: {error}", current.display()))?;
    for entry in entries {
        let entry = entry.map_err(|error| format!("Failed to inspect folder entry: {error}"))?;
        let path = entry.path();
        let metadata = entry
            .metadata()
            .map_err(|error| format!("Failed to inspect {}: {error}", path.display()))?;

        if metadata.is_dir() {
            collect_text_files(root, &path, files)?;
            continue;
        }

        if !metadata.is_file()
            || metadata.len() > MAX_TEXT_FILE_BYTES
            || !is_supported_document(&path)
        {
            continue;
        }

        files.push(read_opened_text_file(&path, root)?);

        if files.len() >= MAX_FOLDER_FILES {
            break;
        }
    }

    Ok(())
}

fn read_opened_text_file(path: &Path, workspace_root: &Path) -> Result<OpenedTextFile, String> {
    let bytes = std::fs::read(path)
        .map_err(|error| format!("Failed to read {}: {error}", path.display()))?;
    let content = String::from_utf8_lossy(&bytes).to_string();
    let relative_path = path
        .strip_prefix(workspace_root)
        .unwrap_or(path)
        .to_string_lossy()
        .replace('\\', "/");

    Ok(OpenedTextFile {
        name: path
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| "untitled.txt".to_string()),
        path: path.to_string_lossy().to_string(),
        relative_path,
        workspace_root: workspace_root.to_string_lossy().to_string(),
        content,
    })
}

fn is_supported_document(path: &Path) -> bool {
    let name = path
        .file_name()
        .map(|name| name.to_string_lossy().to_ascii_lowercase())
        .unwrap_or_default();

    matches!(
        path.extension()
            .map(|extension| extension.to_string_lossy().to_ascii_lowercase())
            .as_deref(),
        Some("md")
            | Some("markdown")
            | Some("html")
            | Some("htm")
            | Some("xml")
            | Some("xsd")
            | Some("dtd")
            | Some("yaml")
            | Some("yml")
            | Some("json")
            | Some("spdx")
    ) || name.ends_with(".spdx.json")
        || name.ends_with(".spdx.yaml")
        || name.ends_with(".spdx.yml")
}

fn safe_preview_file_name(title: &str) -> String {
    let mut name = title
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() || matches!(character, '-' | '_' | '.') {
                character
            } else {
                '-'
            }
        })
        .collect::<String>()
        .trim_matches('-')
        .to_string();

    if name.is_empty() {
        name = "untitled".to_string();
    }

    name.chars().take(80).collect()
}

fn html_preview_content(content: &str, source_path: Option<&str>) -> String {
    let Some(base_href) = source_path.and_then(base_href_for_source_path) else {
        return content.to_string();
    };

    let lower = content.to_ascii_lowercase();
    if lower.contains("<base ") {
        return content.to_string();
    }

    let base_tag = format!(r#"<base href="{}">"#, escape_html_attribute(&base_href));
    if let Some(head_start) = lower.find("<head") {
        if let Some(head_end) = lower[head_start..].find('>') {
            let insert_at = head_start + head_end + 1;
            let mut next = String::with_capacity(content.len() + base_tag.len() + 1);
            next.push_str(&content[..insert_at]);
            next.push('\n');
            next.push_str(&base_tag);
            next.push_str(&content[insert_at..]);
            return next;
        }
    }

    format!("{base_tag}\n{content}")
}

fn base_href_for_source_path(source_path: &str) -> Option<String> {
    let parent = Path::new(source_path).parent()?;
    url::Url::from_directory_path(parent)
        .ok()
        .map(|url| url.to_string())
}

fn escape_html_attribute(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('"', "&quot;")
        .replace('<', "&lt;")
}

pub fn run() {
    // The callback can run before the frontend starts listening (or while it remounts).
    // Keep requests until the frontend acknowledges their IDs; the event only wakes it.
    let pending_requests = PendingOpenRequests::default();
    let forwarded_requests = pending_requests.clone();
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(move |app, args, cwd| {
            if forwarded_requests.enqueue(desktop_open_paths(args, Path::new(&cwd))) {
                let _ = app.emit("desktop-open-request", ());
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .manage(pending_requests)
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_text_file,
            write_text_file,
            read_markdown_image,
            read_text_folder,
            read_startup_files,
            read_dropped_paths,
            open_local_reference,
            pending_open_requests,
            acknowledge_open_requests,
            open_html_preview_window
        ])
        .run(tauri::generate_context!())
        .expect("error while running 哞-编辑器");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn markdown_image_test_root(name: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!(
            "muleditor-image-{name}-{}-{}",
            std::process::id(),
            SystemTime::now().duration_since(UNIX_EPOCH).expect("system time").as_nanos()
        ));
        std::fs::create_dir_all(&root).expect("create image test root");
        root
    }

    #[test]
    fn local_reference_resolves_source_parent_and_decodes_filename_before_reading() {
        let root = markdown_image_test_root("reference-parent");
        let source_dir = root.join("one/two/three");
        let target_dir = root.join("资料");
        std::fs::create_dir_all(&source_dir).expect("create source directory");
        std::fs::create_dir_all(&target_dir).expect("create reference directory");
        let source = source_dir.join("index.md");
        let target = target_dir.join("设计 #1.JSON");
        std::fs::write(&source, "# Reference source").expect("write source fixture");
        std::fs::write(&target, "{\"public\":true}").expect("write target fixture");
        let encoded = percent_encoding::utf8_percent_encode("资料/设计 #1.JSON", percent_encoding::NON_ALPHANUMERIC);
        let reference = format!("../../../{encoded}?download=1#details");

        // canonicalize gives Windows' extended-length prefix; both source spellings work.
        for source in [source.clone(), source.canonicalize().expect("canonical source")] {
            let opened = open_local_reference(source.to_string_lossy().into_owned(), reference.clone())
                .expect("open nested reference");
            assert_eq!(opened.name, "设计 #1.JSON");
            assert_eq!(opened.relative_path, "设计 #1.JSON");
            assert_eq!(opened.path, target.canonicalize().unwrap().to_string_lossy());
            assert_eq!(opened.workspace_root, target_dir.canonicalize().unwrap().to_string_lossy());
            assert_eq!(opened.content, "{\"public\":true}");
        }
        std::fs::remove_dir_all(root).expect("remove local reference fixture");
    }

    #[test]
    fn local_reference_allows_absolute_document_paths() {
        let root = markdown_image_test_root("reference-absolute");
        let target = root.join("absolute target.md");
        std::fs::write(&target, "# Absolute target").expect("write absolute fixture");
        let canonical = target.canonicalize().expect("canonical absolute target");
        for absolute in [target.to_string_lossy().into_owned(), canonical.to_string_lossy().into_owned(),
            percent_encoding::utf8_percent_encode(&canonical.to_string_lossy(), percent_encoding::NON_ALPHANUMERIC).to_string()] {
            let opened = open_local_reference(root.join("source.md").to_string_lossy().into_owned(),
                format!("{absolute}#heading")).expect("open absolute reference");
            assert_eq!(opened.path, canonical.to_string_lossy());
            assert_eq!(opened.content, "# Absolute target");
        }
        std::fs::remove_dir_all(root).expect("remove absolute reference fixture");
    }

    #[test]
    fn local_reference_rejects_urls_device_paths_and_encoded_schemes() {
        let source = std::env::temp_dir().join("reference-source.md");
        for target in ["https://example.com/file.md", "javascript:alert(1)", "data:text/plain,doc.md",
            "file:///C:/docs/readme.md", "file%3A%2F%2F%2FC%3A%2Fdocs%2Freadme.md",
            "//example.com/readme.md", "\\\\.\\device.md", "\\\\?\\GLOBALROOT\\readme.md",
            "C:relative.md", "folder/readme.md:stream"] {
            let error = open_local_reference(source.to_string_lossy().into_owned(), target.into())
                .err().expect("reject non-local target");
            assert_eq!(error.kind, LocalReferenceErrorKind::Unsupported, "target: {target}");
        }
    }

    #[cfg(windows)]
    #[test]
    fn local_reference_resolves_native_unc_paths_without_network_access() {
        let source = Path::new("\\\\?\\UNC\\server\\share\\docs\\nested\\source.md");
        let expected = PathBuf::from("\\\\server\\share\\资料\\target.md");
        for target in ["\\\\server\\share\\资料\\target.md".to_string(),
            "\\\\?\\UNC\\server\\share\\资料\\target.md".to_string(),
            percent_encoding::utf8_percent_encode("\\\\?\\UNC\\server\\share\\资料\\target.md",
                percent_encoding::NON_ALPHANUMERIC).to_string()] {
            assert_eq!(local_reference_path(source, &target).expect("resolve native UNC target"), expected);
        }
        assert_eq!(local_reference_path(source, "../../资料/target.md").expect("resolve relative UNC target"),
            PathBuf::from("\\\\?\\UNC\\server\\share\\资料\\target.md"));
    }

    #[test]
    fn local_reference_rejects_invalid_source_and_encoded_paths() {
        for target in ["readme.md", "../readme.md"] {
            let error = open_local_reference("unsaved/source.md".into(), target.into())
                .err().expect("reject relative source path");
            assert_eq!(error.kind, LocalReferenceErrorKind::Invalid);
        }
        let source = std::env::temp_dir().join("reference-source.md");
        for target in ["", "#heading", "?query", "%FF.md", "readme%00.md"] {
            let error = open_local_reference(source.to_string_lossy().into_owned(), target.into())
                .err().expect("reject malformed local target");
            assert_eq!(error.kind, LocalReferenceErrorKind::Invalid, "target: {target}");
        }
    }

    #[test]
    fn local_reference_reports_missing_folder_and_unsupported_document_types() {
        let root = markdown_image_test_root("reference-errors");
        let source = root.join("source.md").to_string_lossy().into_owned();
        let error = open_local_reference(source.clone(), "missing.md".into()).err().expect("missing error");
        assert_eq!(error.kind, LocalReferenceErrorKind::Missing);
        std::fs::create_dir(root.join("folder.md")).expect("create document-looking folder");
        for target in ["folder.md", ".", "manual.pdf", "program.exe", "data.bin"] {
            let error = open_local_reference(source.clone(), target.into()).err().expect("unsupported target");
            assert_eq!(error.kind, LocalReferenceErrorKind::Unsupported, "target: {target}");
        }
        std::fs::remove_dir_all(root).expect("remove reference errors fixture");
    }

    #[test]
    fn local_reference_rejects_oversized_and_invalid_utf8_documents() {
        let root = markdown_image_test_root("reference-content");
        let source = root.join("source.md").to_string_lossy().into_owned();
        let large = std::fs::File::create(root.join("large.md")).expect("create large document");
        large.set_len(MAX_TEXT_FILE_BYTES + 1).expect("set oversized document length");
        drop(large);
        let error = open_local_reference(source.clone(), "large.md".into()).err().expect("size error");
        assert_eq!(error.kind, LocalReferenceErrorKind::TooLarge);
        std::fs::write(root.join("invalid.md"), [0xff, 0xfe]).expect("write invalid UTF-8 fixture");
        let error = open_local_reference(source, "invalid.md".into()).err().expect("encoding error");
        assert_eq!(error.kind, LocalReferenceErrorKind::Invalid);
        std::fs::remove_dir_all(root).expect("remove content reference fixture");
    }

    #[cfg(windows)]
    #[test]
    fn local_reference_reports_unreadable_files_without_replacing_content() {
        use std::os::windows::fs::OpenOptionsExt;
        let root = markdown_image_test_root("reference-locked");
        let target = root.join("locked.md");
        std::fs::write(&target, "# Public locked fixture").expect("write locked fixture");
        let lock = std::fs::OpenOptions::new().read(true).share_mode(0).open(&target).expect("lock fixture");
        let error = open_local_reference(root.join("source.md").to_string_lossy().into_owned(), "locked.md".into())
            .err().expect("unreadable error");
        assert_eq!(error.kind, LocalReferenceErrorKind::Unavailable);
        drop(lock);
        assert_eq!(std::fs::read_to_string(&target).unwrap(), "# Public locked fixture");
        std::fs::remove_dir_all(root).expect("remove locked reference fixture");
    }

    #[test]
    fn desktop_open_resolves_sender_cwd_and_preserves_unicode_and_spaces() {
        let root = markdown_image_test_root("desktop-cwd");
        let cwd = root.join("sender folder");
        std::fs::create_dir_all(&cwd).expect("create sender cwd");
        let first = root.join("图表 和 公式.md");
        let second = cwd.join("方案.JSON");
        std::fs::write(&first, "# First").expect("write first document");
        std::fs::write(&second, "{}").expect("write second document");

        let paths = desktop_open_paths(
            vec![
                "muleditor.exe".into(),
                "../图表 和 公式.md".into(),
                second.to_string_lossy().into_owned(),
                "--".into(),
                "unsupported.png".into(),
            ],
            &cwd,
        );
        assert_eq!(paths, vec![
            first.canonicalize().unwrap().to_string_lossy().into_owned(),
            second.canonicalize().unwrap().to_string_lossy().into_owned(),
        ]);
        let opened = read_dropped_paths(paths).expect("read forwarded documents");
        assert_eq!(opened.len(), 2);
        assert!(opened.iter().any(|file| file.content == "# First"));
        std::fs::remove_dir_all(root).expect("remove desktop cwd test root");
    }

    #[test]
    fn desktop_open_without_documents_only_activates_the_window() {
        let queue = PendingOpenRequests::default();
        assert!(!queue.enqueue(desktop_open_paths(vec!["muleditor.exe".into()], Path::new("."))));
        assert!(!queue.enqueue(desktop_open_paths(Vec::new(), Path::new("."))));
        assert!(queue.pending().is_empty());
    }

    #[test]
    fn initial_relative_launch_and_forwarded_alias_share_one_document_identity() {
        let root = markdown_image_test_root("startup-relative");
        let cwd = root.join("docs");
        std::fs::create_dir_all(&cwd).expect("create startup cwd");
        let target = root.join("中文 方案.md");
        std::fs::write(&target, "# Shared document").expect("write startup document");

        let initial_argument = std::ffi::OsString::from("../中文 方案.md");
        let initial = read_startup_paths([
            resolve_desktop_path(Path::new(&initial_argument), &cwd),
        ]).expect("read initial relative document");
        let forwarded = desktop_open_paths(
            vec!["muleditor.exe".into(), ".././中文 方案.md".into()],
            &cwd,
        );
        assert_eq!(initial.len(), 1);
        assert_eq!(forwarded, vec![initial[0].path.clone()]);
        assert!(Path::new(&initial[0].path).is_absolute());
        assert_eq!(initial[0].content, "# Shared document");
        std::fs::remove_dir_all(root).expect("remove startup relative test root");
    }

    #[test]
    fn desktop_open_normalizes_missing_paths_without_dropping_them() {
        let root = markdown_image_test_root("desktop-missing");
        let paths = desktop_open_paths(
            vec!["muleditor.exe".into(), "unused/../尚未存在.md".into()],
            &root,
        );
        assert_eq!(paths, vec![root.join("尚未存在.md").to_string_lossy().into_owned()]);
        std::fs::remove_dir_all(root).expect("remove missing desktop test root");
    }

    #[test]
    fn desktop_open_requests_survive_listener_remount_and_partial_acknowledgement() {
        let queue = PendingOpenRequests::default();
        let callback_queue = queue.clone();
        callback_queue.enqueue(vec!["first.md".into(), "second.md".into()]);
        let first_mount = queue.pending();
        assert_eq!(queue.pending(), first_mount, "reading must not consume requests");

        // A later launch can arrive while the first frontend read is still in flight.
        callback_queue.enqueue(vec!["third.md".into()]);
        queue.acknowledge(&[first_mount[0].id, u64::MAX]);
        let remount = queue.pending();
        assert_eq!(remount.len(), 1);
        assert_eq!(remount[0].paths, ["third.md"]);
        assert!(remount[0].id > first_mount[0].id);
        queue.acknowledge(&[first_mount[0].id]);
        assert_eq!(queue.pending(), remount, "repeated ACK must not remove a newer request");
        queue.acknowledge(&[remount[0].id]);
        assert!(queue.pending().is_empty());
    }

    #[test]
    fn concurrent_desktop_launches_remain_individually_acknowledgeable() {
        let queue = PendingOpenRequests::default();
        let launches = (0..8).map(|index| {
            let queue = queue.clone();
            std::thread::spawn(move || {
                queue.enqueue(vec![format!("launch-{index}.md")]);
            })
        }).collect::<Vec<_>>();
        for launch in launches {
            launch.join().expect("launch request thread");
        }
        let pending = queue.pending();
        assert_eq!(pending.len(), 8);
        assert!(pending.windows(2).all(|requests| requests[0].id < requests[1].id));
        let ids = pending.iter().step_by(2).map(|request| request.id).collect::<Vec<_>>();
        queue.acknowledge(&ids);
        let remaining = queue.pending();
        assert_eq!(remaining.len(), 4);
        assert!(remaining.iter().all(|request| !ids.contains(&request.id)));
    }

    #[test]
    fn markdown_image_reads_encoded_chinese_relative_path() {
        let root = markdown_image_test_root("unicode");
        let images = root.join("images");
        std::fs::create_dir_all(&images).expect("create image folder");
        let bytes = b"\x89PNG\r\n\x1a\nexample";
        std::fs::write(images.join("图 1#.png"), bytes).expect("write image");
        let source = root.join("readme.md").to_string_lossy().to_string();
        let uri = read_markdown_image(source.clone(), "images/%E5%9B%BE%201%23.png?next=https://example.com#preview".to_string()).expect("read encoded image");
        assert_eq!(uri, format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes)));
        assert_eq!(uri, read_markdown_image(source, "images/图 1#.png".to_string()).expect("read literal hash image"));
        std::fs::remove_dir_all(root).expect("remove image test root");
    }

    #[test]
    fn markdown_image_reads_parent_directory_image() {
        let root = markdown_image_test_root("parent");
        let docs = root.join("docs");
        std::fs::create_dir_all(&docs).expect("create docs");
        std::fs::write(root.join("logo.gif"), b"GIF89aimage").expect("write image");
        let uri = read_markdown_image(docs.join("readme.md").to_string_lossy().to_string(), "../logo.gif".to_string()).expect("read parent image");
        assert!(uri.starts_with("data:image/gif;base64,"));
        std::fs::remove_dir_all(root).expect("remove image test root");
    }

    #[test]
    fn markdown_image_rejects_non_images_protocols_and_missing_files() {
        let root = markdown_image_test_root("rejection");
        let source = root.join("readme.md").to_string_lossy().to_string();
        std::fs::write(root.join("private.txt"), "private contents").expect("write text");
        std::fs::write(root.join("fake.png"), "private contents").expect("write renamed text");
        assert!(read_markdown_image(source.clone(), "private.txt".to_string()).unwrap_err().contains("Unsupported Markdown image type"));
        assert!(read_markdown_image(source.clone(), "fake.png".to_string()).unwrap_err().contains("invalid Markdown image content"));
        assert!(read_markdown_image(source.clone(), "missing.png".to_string()).unwrap_err().contains("was not found"));
        for path in ["https://example.com/a.png", "file:///a.png", "//server/a.png", "/a.png", "%2Fa.png", "%5Ca.png", "%5C%5Cserver/a.png"] {
            assert!(read_markdown_image(source.clone(), path.to_string()).is_err(), "must reject {path}");
        }
        std::fs::remove_dir_all(root).expect("remove image test root");
    }

    #[test]
    fn markdown_image_rejects_oversized_files_before_loading() {
        let root = markdown_image_test_root("size");
        let file = std::fs::File::create(root.join("large.png")).expect("create large image");
        file.set_len(MAX_MARKDOWN_IMAGE_BYTES + 1).expect("set file size");
        drop(file);
        let error = read_markdown_image(root.join("readme.md").to_string_lossy().to_string(), "large.png".to_string()).unwrap_err();
        assert!(error.contains("10 MiB"));
        std::fs::remove_dir_all(root).expect("remove image test root");
    }

    #[test]
    fn markdown_svg_stays_an_image_data_uri_and_requires_svg_root() {
        let root = markdown_image_test_root("svg");
        let source = root.join("readme.md").to_string_lossy().to_string();
        std::fs::write(root.join("logo.svg"), "<?xml version=\"1.0\"?><!-- logo --><svg xmlns=\"http://www.w3.org/2000/svg\"></svg>").expect("write svg");
        std::fs::write(root.join("fake.svg"), "<html><svg></svg></html>").expect("write fake svg");
        assert!(read_markdown_image(source.clone(), "logo.svg".to_string()).expect("read svg").starts_with("data:image/svg+xml;base64,"));
        assert!(read_markdown_image(source, "fake.svg".to_string()).is_err());
        std::fs::remove_dir_all(root).expect("remove image test root");
    }

    #[test]
    fn read_text_folder_recurses_supported_documents() {
        let root = std::env::temp_dir().join(format!(
            "muleditor-folder-test-{}",
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .expect("system time")
                .as_nanos()
        ));
        let config_dir = root.join("config");
        let schema_dir = root.join("schema");
        std::fs::create_dir_all(&config_dir).expect("create config dir");
        std::fs::create_dir_all(&schema_dir).expect("create schema dir");
        std::fs::write(
            config_dir.join("app.yaml"),
            "schemaRef: ../schema/profile.json#/limits\n",
        )
        .expect("write yaml");
        std::fs::write(
            schema_dir.join("profile.json"),
            "{\"limits\":{\"maxOpenTabs\":4}}\n",
        )
        .expect("write json");
        std::fs::write(root.join("ignored.bin"), [0_u8, 1, 2, 3]).expect("write ignored file");

        let files = read_text_folder(root.to_string_lossy().to_string()).expect("read folder");
        let relative_paths: Vec<_> = files
            .iter()
            .map(|file| file.relative_path.as_str())
            .collect();

        assert_eq!(
            relative_paths,
            vec!["config/app.yaml", "schema/profile.json"]
        );
        assert!(files
            .iter()
            .all(|file| file.workspace_root == root.to_string_lossy()));
        assert!(files[0].content.contains("schemaRef"));

        std::fs::remove_dir_all(root).expect("remove temp folder");
    }

    #[test]
    fn read_startup_paths_opens_supported_file_argument() {
        let root = std::env::temp_dir().join(format!(
            "muleditor-startup-test-{}",
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .expect("system time")
                .as_nanos()
        ));
        std::fs::create_dir_all(&root).expect("create temp dir");
        let file_path = root.join("opened-from-windows.md");
        std::fs::write(&file_path, "# Opened from Windows\n").expect("write markdown");

        let files = read_startup_paths([file_path.clone()]).expect("read startup paths");

        assert_eq!(files.len(), 1);
        assert_eq!(files[0].name, "opened-from-windows.md");
        assert_eq!(files[0].path, file_path.to_string_lossy());
        assert_eq!(files[0].relative_path, "opened-from-windows.md");
        assert_eq!(files[0].workspace_root, root.to_string_lossy());
        assert!(files[0].content.contains("Opened from Windows"));

        std::fs::remove_dir_all(root).expect("remove temp dir");
    }

    #[test]
    fn read_dropped_paths_opens_folder_and_ignores_unsupported_files() {
        let root = std::env::temp_dir().join(format!(
            "muleditor-drop-test-{}",
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .expect("system time")
                .as_nanos()
        ));
        let nested = root.join("nested");
        std::fs::create_dir_all(&nested).expect("create nested dir");
        std::fs::write(root.join("profile.json"), "{\"name\":\"drop\"}\n").expect("write json");
        std::fs::write(nested.join("pipeline.yaml"), "ref: ../profile.json#/name\n")
            .expect("write yaml");
        std::fs::write(root.join("ignored.exe"), [0_u8, 1, 2]).expect("write ignored");

        let files = read_dropped_paths(vec![root.to_string_lossy().to_string()])
            .expect("read dropped folder");
        let relative_paths: Vec<_> = files
            .iter()
            .map(|file| file.relative_path.as_str())
            .collect();

        assert_eq!(relative_paths, vec!["nested/pipeline.yaml", "profile.json"]);
        assert!(files
            .iter()
            .all(|file| file.workspace_root == root.to_string_lossy()));

        std::fs::remove_dir_all(root).expect("remove temp dir");
    }

    #[test]
    fn html_preview_content_injects_base_href() {
        let root = std::env::temp_dir().join("muleditor-preview-base-test");
        let source_path = root.join("pages").join("index.html");
        let source = source_path.to_string_lossy().to_string();
        let content = "<!doctype html><html><head><title>Test</title></head><body></body></html>";
        let preview = html_preview_content(content, Some(&source));

        assert!(preview.contains("<base href=\"file://"));
        assert!(preview.contains("/pages/"));
        assert!(preview.contains("<head>\n<base"));
    }
}
